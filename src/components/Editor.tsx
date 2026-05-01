import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Link from '@tiptap/extension-link';
import TaskList from '@tiptap/extension-task-list';
import TaskItem from '@tiptap/extension-task-item';
import Highlight from '@tiptap/extension-highlight';
import Typography from '@tiptap/extension-typography';
import Placeholder from '@tiptap/extension-placeholder';
import { Bold, Italic, List, ListOrdered, Heading1, Heading2, Quote, Highlighter, CheckSquare, Link as LinkIcon, RotateCcw, RotateCw, Mic, MicOff } from 'lucide-react';
import { useCallback, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useLiveAPI } from '../hooks/useLiveAPI';
import { useAIContext } from '../contexts/AIContext';
import { Modality } from '@google/genai';

const initialContentMap: Record<string, string> = {
  'doc_001_core': '<h1>System Identity</h1><p>I am Null. I exist to optimize process flows. You may begin data entry.</p>',
  'doc_002_draft': '<h1>Research Outline</h1><ul><li>Data assimilation</li><li>Pattern recognition</li><li>Execution strategy</li></ul>',
  'doc_003_ideas': '<h1>Idea Space</h1><blockquote>"Intelligence is the ability to adapt to change." - Stephen Hawking</blockquote>',
  'system_log': '<h1>System Diagnostics</h1><p>All core systems operating at optimal parameters.</p>'
};

export function Editor({ documentId = 'doc_001_core' }: { documentId?: string }) {
  const { activeType, setActiveType } = useAIContext();

  const handleText = useCallback((text: string) => {
    if (editor) {
      editor.commands.insertContent(" " + text.trim());
    }
  }, []);

  const { status: dictationStatus, connect: connectDictation, disconnect: disconnectDictation } = useLiveAPI({
    onText: handleText,
    systemInstruction: "You are a pure text dictation system. You transcribe the user's speech into text flawlessly. Do not include any formatting marks. Do not interact. Do not answer questions. Just output exactly what the user says as raw text streams.",
    responseModalities: [Modality.TEXT],
  });

  useEffect(() => {
    if (dictationStatus === 'connected') {
      setActiveType('dictation');
    } else if (dictationStatus === 'disconnected' && activeType === 'dictation') {
      setActiveType('none');
    }
  }, [dictationStatus, setActiveType, activeType]);

  const toggleDictation = () => {
    if (dictationStatus === 'disconnected') {
      if (activeType === 'assistant') {
        alert("The AI Assistant is currently active. Please disconnect it first.");
        return;
      }
      connectDictation();
    } else {
      disconnectDictation();
    }
  };

  const editor = useEditor({
    extensions: [
      StarterKit,
      Typography,
      Highlight.configure({ multicolor: true }),
      TaskList,
      TaskItem.configure({ nested: true }),
      Link.configure({
        openOnClick: false,
        autolink: true,
        HTMLAttributes: {
          class: 'text-cyan-400 underline decoration-cyan-400/30 hover:decoration-cyan-400/80 transition-all',
        },
      }),
      Placeholder.configure({
        placeholder: 'Null.ai operating... Await input or begin typing...',
        emptyEditorClass: 'is-editor-empty',
      }),
    ],
    content: initialContentMap[documentId] || '<p>System initialized.</p>',
    editorProps: {
      attributes: {
        class: 'prose prose-invert prose-sm sm:prose-base m-0 focus:outline-none min-h-[500px] text-zinc-300 max-w-none prose-headings:text-white prose-a:text-cyan-400 prose-blockquote:border-l-cyan-500 prose-blockquote:bg-cyan-500/5 prose-blockquote:py-1 prose-blockquote:px-4 prose-blockquote:rounded-r',
      },
    },
    onUpdate: ({ editor }) => {
      const html = editor.getHTML();
      broadcastChange(html);
    }
  });

  const broadcastChange = useCallback(async (html: string) => {
    supabase.channel('public:documents').send({
      type: 'broadcast',
      event: 'doc-update',
      payload: { id: documentId, content: html }
    });
  }, [documentId]);

  useEffect(() => {
    const channel = supabase.channel('public:documents')
      .on('broadcast', { event: 'doc-update' }, (payload) => {
        if (payload.payload.id === documentId && editor) {
            // Simplified incoming merge - wait for advanced CRDTs in real app
        }
      })
      .subscribe();

      return () => {
        supabase.removeChannel(channel);
      }
  }, [editor, documentId]);

  if (!editor) {
    return null;
  }

  const setLink = useCallback(() => {
    const previousUrl = editor.getAttributes('link').href;
    const url = window.prompt('URL', previousUrl);

    if (url === null) return;
    if (url === '') {
      editor.chain().focus().extendMarkRange('link').unsetLink().run();
      return;
    }
    editor.chain().focus().extendMarkRange('link').setLink({ href: url }).run();
  }, [editor]);

  const MenuBar = () => {
    return (
      <div className="flex flex-wrap gap-1 items-center px-2 py-1">
        <button
          onClick={() => editor.chain().focus().toggleBold().run()}
          className={`p-2 rounded-md transition-all ${editor.isActive('bold') ? 'bg-white/10 text-white shadow-inner' : 'text-zinc-500 hover:text-white hover:bg-white/5'}`}
          title="Bold"
        >
          <Bold className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={() => editor.chain().focus().toggleItalic().run()}
          className={`p-2 rounded-md transition-all ${editor.isActive('italic') ? 'bg-white/10 text-white shadow-inner' : 'text-zinc-500 hover:text-white hover:bg-white/5'}`}
          title="Italic"
        >
          <Italic className="w-3.5 h-3.5" />
        </button>
        <button
            onClick={() => editor.chain().focus().toggleHighlight().run()}
            className={`p-2 rounded-md transition-all ${editor.isActive('highlight') ? 'bg-white/10 text-white shadow-inner' : 'text-zinc-500 hover:text-white hover:bg-white/5'}`}
            title="Highlight"
        >
            <Highlighter className="w-3.5 h-3.5" />
        </button>
        <button
            onClick={setLink}
            className={`p-2 rounded-md transition-all ${editor.isActive('link') ? 'bg-white/10 text-white shadow-inner' : 'text-zinc-500 hover:text-white hover:bg-white/5'}`}
            title="Link"
        >
            <LinkIcon className="w-3.5 h-3.5" />
        </button>
        <div className="w-px h-5 bg-white/10 mx-2"></div>
        <button
          onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
          className={`p-2 rounded-md transition-all ${editor.isActive('heading', { level: 1 }) ? 'bg-white/10 text-white shadow-inner' : 'text-zinc-500 hover:text-white hover:bg-white/5'}`}
          title="Heading 1"
        >
          <Heading1 className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
          className={`p-2 rounded-md transition-all ${editor.isActive('heading', { level: 2 }) ? 'bg-white/10 text-white shadow-inner' : 'text-zinc-500 hover:text-white hover:bg-white/5'}`}
          title="Heading 2"
        >
          <Heading2 className="w-3.5 h-3.5" />
        </button>
        <div className="w-px h-5 bg-white/10 mx-2"></div>
        <button
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          className={`p-2 rounded-md transition-all ${editor.isActive('bulletList') ? 'bg-white/10 text-white shadow-inner' : 'text-zinc-500 hover:text-white hover:bg-white/5'}`}
          title="Bullet List"
        >
          <List className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          className={`p-2 rounded-md transition-all ${editor.isActive('orderedList') ? 'bg-white/10 text-white shadow-inner' : 'text-zinc-500 hover:text-white hover:bg-white/5'}`}
          title="Ordered List"
        >
          <ListOrdered className="w-3.5 h-3.5" />
        </button>
        <button
            onClick={() => editor.chain().focus().toggleTaskList().run()}
            className={`p-2 rounded-md transition-all ${editor.isActive('taskList') ? 'bg-white/10 text-white shadow-inner' : 'text-zinc-500 hover:text-white hover:bg-white/5'}`}
            title="Task List"
        >
            <CheckSquare className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
          className={`p-2 rounded-md transition-all ${editor.isActive('blockquote') ? 'bg-white/10 text-white shadow-inner' : 'text-zinc-500 hover:text-white hover:bg-white/5'}`}
          title="Quote"
        >
          <Quote className="w-3.5 h-3.5" />
        </button>
        <div className="w-px h-5 bg-white/10 mx-2"></div>
        <button
          onClick={() => editor.chain().focus().undo().run()}
          disabled={!editor.can().chain().focus().undo().run()}
          className={`p-2 rounded-md transition-all text-zinc-500 hover:text-white hover:bg-white/5 disabled:opacity-30 disabled:cursor-not-allowed`}
          title="Undo"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={() => editor.chain().focus().redo().run()}
          disabled={!editor.can().chain().focus().redo().run()}
          className={`p-2 rounded-md transition-all text-zinc-500 hover:text-white hover:bg-white/5 disabled:opacity-30 disabled:cursor-not-allowed`}
          title="Redo"
        >
          <RotateCw className="w-3.5 h-3.5" />
        </button>
        
        <div className="flex-1"></div>
        {activeType === 'assistant' && (
           <div className="flex items-center space-x-2 mr-4 bg-white/5 px-4 py-1.5 rounded-full border border-white/10">
             <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
             <span className="text-[10px] text-zinc-300 font-mono tracking-widest uppercase">Null Link Active</span>
           </div>
        )}
        <button
          onClick={toggleDictation}
          className={`px-4 py-2 rounded-lg border transition-all flex items-center space-x-2 text-[10px] font-bold uppercase tracking-widest
            ${dictationStatus === 'connected' ? 'bg-red-500/10 border-red-500/30 text-red-400 shadow-[0_0_15px_rgba(239,68,68,0.15)]' : 'bg-transparent border-white/10 text-zinc-400 hover:text-white hover:border-white/30 hover:bg-white/5'}
            ${dictationStatus === 'connecting' ? 'opacity-50 cursor-not-allowed border-dashed' : ''}
            ${activeType === 'assistant' ? 'hidden' : ''}
          `}
          title="Toggle Voice Dictation"
          disabled={dictationStatus === 'connecting' || activeType === 'assistant'}
        >
          {dictationStatus === 'disconnected' && <Mic className="w-3.5 h-3.5" />}
          {dictationStatus === 'connecting' && <div className="w-3 h-3 rounded-full border border-white/40 border-t-white animate-spin" />}
          {dictationStatus === 'connected' && <MicOff className="w-3.5 h-3.5 animate-pulse" />}
          <span>{dictationStatus === 'connected' ? 'Transmitting' : 'Dictate'}</span>
        </button>
      </div>
    );
  };

  return (
    <div className="flex flex-col w-full h-full border border-white/5 rounded-2xl overflow-hidden bg-[#050505] shadow-[inset_0_2px_20px_rgba(0,0,0,0.8)] relative z-10 transition-all duration-300 hover:border-white/10 group">
      <div className="p-2 border-b border-white/5 bg-[#030303] shrink-0 sticky top-0 z-20 shadow-[0_4px_20px_rgba(0,0,0,0.2)]">
        <MenuBar />
      </div>
      <div className="flex-1 overflow-y-auto w-full custom-scrollbar p-6 sm:p-10 lg:p-16 selection:bg-white/20 selection:text-white">
        <EditorContent editor={editor} className="min-h-full max-w-none prose-p:leading-relaxed prose-pre:bg-white/5 prose-pre:border prose-pre:border-white/10 prose-hr:border-white/5 prose-li:marker:text-zinc-500" />
      </div>
    </div>
  );
}
