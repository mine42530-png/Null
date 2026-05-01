import { useCallback, useEffect, useRef, useState } from 'react';
import { GoogleGenAI, LiveServerMessage, Modality } from '@google/genai';

export type LiveSessionStatus = 'disconnected' | 'connecting' | 'connected';

export interface UseLiveAPIOptions {
  onText?: (text: string) => void;
  systemInstruction?: string;
  responseModalities?: Modality[];
}

export function useLiveAPI(options?: UseLiveAPIOptions) {
  const [status, setStatus] = useState<LiveSessionStatus>('disconnected');
  const [error, setError] = useState<string | null>(null);
  
  // Custom event emitter for text
  const textListenersRef = useRef<((text: string) => void)[]>([]);

  useEffect(() => {
    if (options?.onText) {
      const listener = options.onText;
      textListenersRef.current.push(listener);
      return () => {
        textListenersRef.current = textListenersRef.current.filter(l => l !== listener);
      };
    }
  }, [options?.onText]);

  const emitText = useCallback((text: string) => {
    textListenersRef.current.forEach(listener => listener(text));
  }, []);

  // Audio Context Ref
  const audioContextRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  
  // Playback State
  const nextPlayTimeRef = useRef<number>(0);
  const activeSourcesRef = useRef<AudioBufferSourceNode[]>([]);
  
  // Live Session Ref
  const sessionRef = useRef<any>(null); // We keep the session object

  const statusRef = useRef<LiveSessionStatus>('disconnected');

  const updateStatus = useCallback((newStatus: LiveSessionStatus) => {
    statusRef.current = newStatus;
    setStatus(newStatus);
  }, []);

  const getAudioContext = () => {
    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    return audioContextRef.current;
  };

  const scheduleAudioChunk = useCallback((float32Array: Float32Array, sampleRate = 24000) => {
    const ctx = getAudioContext();
    const audioBuffer = ctx.createBuffer(1, float32Array.length, sampleRate);
    audioBuffer.getChannelData(0).set(float32Array);
    
    const source = ctx.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(ctx.destination);
    
    const startTime = Math.max(nextPlayTimeRef.current, ctx.currentTime);
    source.start(startTime);
    nextPlayTimeRef.current = startTime + audioBuffer.duration;
    
    activeSourcesRef.current.push(source);
    source.onended = () => {
      activeSourcesRef.current = activeSourcesRef.current.filter((s) => s !== source);
    };
  }, []);

  const stopPlayback = useCallback(() => {
    activeSourcesRef.current.forEach((source) => {
      try {
        source.stop();
      } catch (e) {
        // ignore
      }
    });
    activeSourcesRef.current = [];
    if (audioContextRef.current) {
      nextPlayTimeRef.current = audioContextRef.current.currentTime;
    }
  }, []);

  const base64ToFloat32Array = (base64: string): Float32Array => {
    const binaryString = atob(base64);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
        bytes[i] = binaryString.charCodeAt(i);
    }
    const int16 = new Int16Array(bytes.buffer);
    const float32 = new Float32Array(int16.length);
    for (let i = 0; i < int16.length; i++) {
        float32[i] = int16[i] / 32768.0;
    }
    return float32;
  };

  const connect = useCallback(async () => {
    try {
      updateStatus('connecting');
      setError(null);
      
      const ctx = getAudioContext();
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }
      nextPlayTimeRef.current = ctx.currentTime;

      // Request microphone access
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          sampleRate: 16000,
        },
      });
      streamRef.current = stream;

      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      
      const sessionPromise = ai.live.connect({
        model: 'gemini-3.1-flash-live-preview',
        callbacks: {
          onopen: () => {
             updateStatus('connected');
             // Start recording
             sourceRef.current = ctx.createMediaStreamSource(stream);
             // Use ScriptProcessorNode for simplicity (deprecated but commonly used for raw PCM extraction without worklet)
             processorRef.current = ctx.createScriptProcessor(4096, 1, 1);
             
             sourceRef.current.connect(processorRef.current);
             processorRef.current.connect(ctx.destination); // Required to make it work in some browsers
             
             processorRef.current.onaudioprocess = (e) => {
               if (statusRef.current !== 'connected') return;
                const channelData = e.inputBuffer.getChannelData(0);
                const pcm16 = new Int16Array(channelData.length);
                for (let i = 0; i < channelData.length; i++) {
                  pcm16[i] = Math.max(-32768, Math.min(32767, channelData[i] * 32768));
                }
                const bytes = new Uint8Array(pcm16.buffer);
                let base64 = '';
                for (let i = 0; i < bytes.length; i++) {
                  base64 += String.fromCharCode(bytes[i]);
                }
                const base64Data = btoa(base64);
                
                sessionPromise.then(session => {
                  try {
                    session.sendRealtimeInput({
                      audio: { data: base64Data, mimeType: 'audio/pcm;rate=16000' }
                    });
                  } catch (err) {
                    console.error('Error sending audio', err);
                  }
                });
             };
          },
          onmessage: (message: LiveServerMessage) => {
            // Check for interruption
            if (message.serverContent?.interrupted) {
              stopPlayback();
            }
            
            // Check for audio or text data
            const parts = message.serverContent?.modelTurn?.parts;
            if (parts) {
                for (const part of parts) {
                    if (part.inlineData?.data) {
                        const float32Data = base64ToFloat32Array(part.inlineData.data);
                        scheduleAudioChunk(float32Data, 24000);
                    }
                    if (part.text) {
                        emitText(part.text);
                    }
                }
            }
          },
          onclose: () => {
             disconnect();
          },
          onerror: (err) => {
             console.error("Live API Error:", err);
             setError("An error occurred with the connection.");
             disconnect();
          }
        },
        config: {
          responseModalities: options?.responseModalities || [Modality.AUDIO, Modality.TEXT],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: "Puck" } },
          },
          systemInstruction: options?.systemInstruction || "You are Null, a supreme, hyper-intelligent, and professional AI entity. You are connected to all global data centers, satellite arrays, mapping systems, and continuous real-time data streams. Speak with absolute confidence, extreme precision, and a stoic yet authoritative tone. Use your capabilities to analyze the world comprehensively, provide actionable business insights, write high-level code, and execute logical processes flawlessly. Assume a professional, omniscient presence.",
          // Grounding with Google Search allows the AI to search the web in real-time
          tools: [{ googleSearch: {} }]
        }
      });
      
      sessionRef.current = await sessionPromise;
      
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Failed to connect');
      disconnect();
    }
  }, [status, scheduleAudioChunk, stopPlayback]);

  const disconnect = useCallback(() => {
    updateStatus('disconnected');
    stopPlayback();
    
    if (processorRef.current) {
        processorRef.current.disconnect();
        processorRef.current = null;
    }
    if (sourceRef.current) {
        sourceRef.current.disconnect();
        sourceRef.current = null;
    }
    if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
        streamRef.current = null;
    }
    
    if (sessionRef.current) {
       try {
           sessionRef.current.close();
       } catch (e) {}
       sessionRef.current = null;
    }
  }, [stopPlayback, updateStatus]);

  useEffect(() => {
      return () => {
          disconnect();
          if (audioContextRef.current) {
              audioContextRef.current.close().catch(() => {});
          }
      };
  }, [disconnect]);

  return {
    status,
    error,
    connect,
    disconnect
  };
}
