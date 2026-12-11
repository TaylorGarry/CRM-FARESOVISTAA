import React, { useRef, useState } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import Link from '@tiptap/extension-link';
import { TextStyle } from '@tiptap/extension-text-style';
import { Color } from '@tiptap/extension-color';
import Image from '@tiptap/extension-image';
import toast from 'react-hot-toast';
import { bookingApi } from '../../services/bookingApi';

interface RichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  minHeight?: number;
}

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const MAX_FILES_PER_BATCH = 10;

const btnBase =
  'inline-flex items-center justify-center gap-1 h-7 min-w-7 px-1.5 rounded-md text-[12px] text-black ' +
  'hover:bg-gray-100 active:bg-gray-200 transition disabled:opacity-40 disabled:cursor-not-allowed';
const btnActive = 'bg-[rgb(97,118,101)]/10 text-[rgb(97,118,101)]';
const Divider = () => <span className="mx-0.5 h-5 w-px bg-gray-200" />;

const RichTextEditor: React.FC<RichTextEditorProps> = ({
  value,
  onChange,
  placeholder = 'Itinerary content and screenshots here...',
  minHeight = 220,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const replaceFileInputRef = useRef<HTMLInputElement>(null);
  const editorRef = useRef<ReturnType<typeof useEditor> | null>(null);
  const [selectedImagePos, setSelectedImagePos] = useState<number | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadMessage, setUploadMessage] = useState<string>('');

  /* --------------------------------------------------------------- */
  /* Upload helper — shared by button, paste and drop                 */
  /* --------------------------------------------------------------- */
  const uploadAndInsertMany = async (files: File[]) => {
    if (files.length === 0) return;

    if (files.length > MAX_FILES_PER_BATCH) {
      toast.error(`Please upload at most ${MAX_FILES_PER_BATCH} images at once`);
      return;
    }

    for (const f of files) {
      if (!f.type.startsWith('image/')) {
        toast.error('Only image files are allowed');
        return;
      }
      if (f.size > MAX_FILE_SIZE) {
        toast.error(`${f.name} is over 5 MB`);
        return;
      }
    }

    const toastId = toast.loading(
      files.length > 1 ? `Uploading ${files.length} images...` : 'Uploading image...'
    );

    setIsUploading(true);
    setUploadMessage(
      files.length > 1 ? `Uploading ${files.length} images…` : 'Uploading image…'
    );

    try {
      const res = await bookingApi.uploadItineraryImage(files);

      const ed = editorRef.current;
      if (!ed) {
        toast.error('Editor not ready', { id: toastId });
        return;
      }

      if (res.data.success && res.data.images?.length) {
        for (const img of res.data.images) {
          ed.chain().focus().setImage({ src: img.url, uploaderId: img.uploader_id, uploaderLogin: img.uploader_login, uploadedAt: img.uploaded_at } as any).run();
        }

        toast.success(
          files.length > 1 ? `${files.length} images inserted` : 'Image inserted',
          { id: toastId }
        );
      } else {
        toast.error('Upload failed', { id: toastId });
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Upload failed', { id: toastId });
    } finally {
      setIsUploading(false);
      setUploadMessage('');
    }
  };

  /* --------------------------------------------------------------- */
  /* Editor                                                           */
  /* --------------------------------------------------------------- */
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
      }),
      Underline,
      Link.configure({ openOnClick: false, autolink: true }),
      TextStyle,
      Color,
      Image.extend({
        addAttributes() {
          return {
            ...this.parent?.(),
            uploaderId: { default: null, parseHTML: (element) => element.getAttribute('data-uploader-id'), renderHTML: (attributes) => attributes.uploaderId ? { 'data-uploader-id': attributes.uploaderId } : {} },
            uploaderLogin: { default: null, parseHTML: (element) => element.getAttribute('data-uploader-login'), renderHTML: (attributes) => attributes.uploaderLogin ? { 'data-uploader-login': attributes.uploaderLogin } : {} },
            uploadedAt: { default: null, parseHTML: (element) => element.getAttribute('data-uploaded-at'), renderHTML: (attributes) => attributes.uploadedAt ? { 'data-uploaded-at': attributes.uploadedAt } : {} },
          };
        },
      }).configure({
        inline: false,
        allowBase64: false,
        HTMLAttributes: {
          class: 'rounded-md border border-slate-200 max-w-full h-auto',
        },
      }),
    ],
    content: value || '',
    onUpdate: ({ editor }) => {
      onChange(editor.getHTML());
    },
    onSelectionUpdate: ({ editor }) => {
      const selection = editor.state.selection as any;
      setSelectedImagePos(
        selection.node?.type?.name === 'image' ? selection.from : null
      );
    },
    editorProps: {
      attributes: {
        class:
          'prose prose-sm max-w-none focus:outline-none px-3 sm:px-4 py-3 text-sm text-slate-700',
        style: `min-height: ${minHeight}px`,
        'data-placeholder': placeholder,
      },
      handlePaste(_view, event) {
        const items = Array.from(event.clipboardData?.items || []);
        const imageFiles: File[] = [];
        for (const item of items) {
          if (item.type.startsWith('image/')) {
            const f = item.getAsFile();
            if (f) imageFiles.push(f);
          }
        }
        if (imageFiles.length > 0) {
          uploadAndInsertMany(imageFiles);
          return true;
        }
        return false;
      },
      handleDrop(_view, event) {
        const files = Array.from(event.dataTransfer?.files || []);
        const imageFiles = files.filter((f) => f.type.startsWith('image/'));
        if (imageFiles.length > 0) {
          event.preventDefault();
          uploadAndInsertMany(imageFiles);
          return true;
        }
        return false;
      },
    },
  });

  React.useEffect(() => {
    editorRef.current = editor;
  }, [editor]);

  if (!editor) return null;

  /* --------------------------------------------------------------- */
  /* Toolbar helpers                                                  */
  /* --------------------------------------------------------------- */
  const setLink = () => {
    const previous = editor.getAttributes('link').href;
    const url = window.prompt('Enter URL', previous || 'https://');
    if (url === null) return;
    if (url === '') {
      editor.chain().focus().extendMarkRange('link').unsetLink().run();
      return;
    }
    editor.chain().focus().extendMarkRange('link').setLink({ href: url }).run();
  };

  const setColor = (color: string) => {
    editor.chain().focus().setColor(color).run();
  };

  const handleImageButton = () => {
    fileInputRef.current?.click();
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files ? Array.from(e.target.files) : [];
    e.target.value = '';
    if (files.length > 0) uploadAndInsertMany(files);
  };

  const handleReplaceImage = () => {
    if (selectedImagePos === null) {
      toast.error('Click on an image first to replace it');
      return;
    }
    replaceFileInputRef.current?.click();
  };

  const handleReplaceImageChange = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';

    if (!file || selectedImagePos === null) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Only image files are allowed');
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      toast.error(`${file.name} is over 5 MB`);
      return;
    }

    setIsUploading(true);
    setUploadMessage('Replacing image…');

    try {
      const res = await bookingApi.uploadItineraryImage([file]);
      const uploadedImage = res.data.images?.[0];
      const imageUrl = uploadedImage?.url;
      const selectedNode = editor.state.doc.nodeAt(selectedImagePos);

      if (!res.data.success || !imageUrl || selectedNode?.type.name !== 'image') {
        toast.error('Image replacement failed');
        return;
      }

      editor
        .chain()
        .focus()
        .setNodeSelection(selectedImagePos)
        .updateAttributes('image', { src: imageUrl, uploaderId: uploadedImage.uploader_id, uploaderLogin: uploadedImage.uploader_login, uploadedAt: uploadedImage.uploaded_at })
        .run();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Image replacement failed');
    } finally {
      setIsUploading(false);
      setUploadMessage('');
    }
  };

  const handleDeleteImage = () => {
    if (selectedImagePos === null) {
      toast.error('Click on an image first to delete it');
      return;
    }

    const selectedNode = editor.state.doc.nodeAt(selectedImagePos);
    if (selectedNode?.type.name !== 'image') {
      toast.error('Click on an image first to delete it');
      return;
    }

    editor.chain().focus().setNodeSelection(selectedImagePos).deleteSelection().run();
  };

  /* --------------------------------------------------------------- */
  /* Resize selected image                                            */
  /* --------------------------------------------------------------- */
  const resizeSelectedImage = (deltaPercent: number) => {
    const { state } = editor;
    const { selection } = state;
    const node = (selection as any).node;

    if (!node || node.type.name !== 'image') {
      toast.error('Click on an image first to resize it');
      return;
    }

    const currentWidth = parseInt(node.attrs.width || '0', 10) || 0;
    const fallback =
      typeof window !== 'undefined' ? Math.round(window.innerWidth * 0.6) : 600;

    const baseWidth = currentWidth || fallback;
    const nextWidth = Math.max(
      80,
      Math.min(2000, Math.round(baseWidth * (1 + deltaPercent / 100)))
    );

    editor.chain().focus().updateAttributes('image', { width: String(nextWidth) }).run();
  };

  return (
  <div className="w-full border border-gray-200 rounded-lg overflow-hidden bg-white focus-within:ring-2 focus-within:ring-[rgb(97,118,101)]/30 focus-within:border-[rgb(97,118,101)] transition">
    <input
      ref={fileInputRef}
      type="file"
      accept="image/*"
      multiple
      className="hidden"
      onChange={handleFileInputChange}
    />
    <input
      ref={replaceFileInputRef}
      type="file"
      accept="image/*"
      className="hidden"
      onChange={handleReplaceImageChange}
    />

    {/* ---------- Toolbar ---------- */}
    <div className="flex flex-wrap items-center gap-1 border-b border-gray-200 bg-gray-50 px-2 py-1.5">

      {/* Text styles */}
      <button type="button" onClick={() => editor.chain().focus().toggleBold().run()}
        className={`${btnBase} ${editor.isActive('bold') ? btnActive : ''} font-bold`} title="Bold">B</button>
      <button type="button" onClick={() => editor.chain().focus().toggleItalic().run()}
        className={`${btnBase} ${editor.isActive('italic') ? btnActive : ''} italic`} title="Italic">I</button>
      <button type="button" onClick={() => editor.chain().focus().toggleUnderline().run()}
        className={`${btnBase} ${editor.isActive('underline') ? btnActive : ''} underline`} title="Underline">U</button>

      <Divider />

      {/* Lists */}
      <button type="button" onClick={() => editor.chain().focus().toggleBulletList().run()}
        className={`${btnBase} ${editor.isActive('bulletList') ? btnActive : ''}`} title="Bullet list">
        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
            d="M4 6h.01M4 12h.01M4 18h.01M8 6h12M8 12h12M8 18h12" />
        </svg>
      </button>
      <button type="button" onClick={() => editor.chain().focus().toggleOrderedList().run()}
        className={`${btnBase} ${editor.isActive('orderedList') ? btnActive : ''}`} title="Numbered list">
        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
            d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01" />
        </svg>
      </button>

      <Divider />

      {/* Blocks */}
      <button type="button" onClick={() => editor.chain().focus().toggleBlockquote().run()}
        className={`${btnBase} ${editor.isActive('blockquote') ? btnActive : ''}`} title="Quote">
        <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24">
          <path d="M7.17 6A5.17 5.17 0 002 11.17V18h6.83v-6.83H5.17A2 2 0 017.17 9V6zm10 0A5.17 5.17 0 0012 11.17V18h6.83v-6.83h-3.66a2 2 0 012-2.17V6z" />
        </svg>
      </button>
      <button type="button" onClick={() => editor.chain().focus().setHorizontalRule().run()}
        className={btnBase} title="Horizontal rule">―</button>

      <Divider />

      {/* Links */}
      <button type="button" onClick={setLink}
        className={`${btnBase} ${editor.isActive('link') ? btnActive : ''}`} title="Add link">
        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
            d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
        </svg>
      </button>
      <button type="button" onClick={() => editor.chain().focus().unsetLink().run()}
        className={btnBase} title="Remove link">
        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
            d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101M3 3l18 18" />
        </svg>
      </button>

      <Divider />

      {/* Images */}
      <button type="button" onClick={handleImageButton} className={btnBase} title="Insert image(s) from computer">
        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
            d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14M14 8h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
        <span className="hidden sm:inline">Image</span>
      </button>
      <button type="button" onClick={() => resizeSelectedImage(10)} className={btnBase} title="Enlarge selected image">
        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
        </svg>
      </button>
      <button type="button" onClick={() => resizeSelectedImage(-10)} className={btnBase} title="Shrink selected image">
        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4" />
        </svg>
      </button>
      <button type="button" onClick={handleReplaceImage} className={btnBase}
        title="Replace selected image" disabled={selectedImagePos === null}>
        <span className="hidden sm:inline">Replace</span>
        <svg className="w-3.5 h-3.5 sm:hidden" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
            d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
        </svg>
      </button>
      <button type="button" onClick={handleDeleteImage} className={btnBase}
        title="Delete selected image" disabled={selectedImagePos === null}>
        <span className="hidden sm:inline">Delete</span>
        <svg className="w-3.5 h-3.5 sm:hidden" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
            d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
        </svg>
      </button>

      <Divider />

      {/* Colors */}
      <div className="flex items-center gap-1">
        {['#0f172a', '#dc2626', '#0284c7', '#16a34a', '#ca8a04'].map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setColor(c)}
            className="w-5 h-5 rounded-md border border-gray-200 hover:border-gray-400 active:scale-95 transition"
            style={{ backgroundColor: c }}
            title={`Text color ${c}`}
          />
        ))}
      </div>

      <Divider />

      {/* Misc */}
      <button type="button"
        onClick={() => editor.chain().focus().unsetAllMarks().clearNodes().run()}
        className={btnBase} title="Clear formatting">
        <span className="hidden sm:inline">Clear</span>
        <svg className="w-3.5 h-3.5 sm:hidden" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
            d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
      <button type="button" onClick={() => editor.chain().focus().undo().run()} className={btnBase} title="Undo">
        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
            d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" />
        </svg>
      </button>
      <button type="button" onClick={() => editor.chain().focus().redo().run()} className={btnBase} title="Redo">
        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
            d="M21 10H11a8 8 0 00-8 8v2m18-10l-6 6m6-6l-6-6" />
        </svg>
      </button>
    </div>

    {/* ---------- Editor area ---------- */}
    <div className="bg-white relative">
      <EditorContent editor={editor} />

      {/* Upload / Replace loading overlay */}
      {isUploading && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-white/80 cursor-wait">
          <div className="flex flex-col items-center gap-3 px-6 py-5 rounded-lg bg-white border border-gray-200">
            <svg className="w-8 h-8 animate-spin text-[rgb(97,118,101)]" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
            </svg>
            <p className="text-sm font-semibold text-black">
              {uploadMessage || 'Processing…'}
            </p>
            <p className="text-xs text-black/60">Please wait, do not close this page.</p>
          </div>
        </div>
      )}
    </div>

    <style>{`
      .ProseMirror p.is-editor-empty:first-child::before {
        content: attr(data-placeholder);
        float: left;
        color: #9ca3af;
        pointer-events: none;
        height: 0;
      }
      .ProseMirror { min-height: inherit; }
      .ProseMirror ul { list-style: disc; padding-left: 1.25rem; }
      .ProseMirror ol { list-style: decimal; padding-left: 1.25rem; }
      .ProseMirror blockquote {
        border-left: 3px solid #d1d5db; padding-left: 0.75rem; color: #374151;
      }
      .ProseMirror hr { border-color: #e5e7eb; margin: 0.75rem 0; }
      .ProseMirror a { color: rgb(97,118,101); text-decoration: underline; }
      .ProseMirror img {
        width: calc(50% - 12px);
        max-width: calc(50% - 12px);
        display: inline-block;
        vertical-align: top;
        height: auto;
        border-radius: 6px;
        border: 1px solid #e5e7eb;
        margin: 8px 6px;
        box-sizing: border-box;
      }
      @media (max-width: 640px) {
        .ProseMirror img {
          width: 100%;
          max-width: 100%;
          margin: 8px 0;
        }
      }
      .ProseMirror img.ProseMirror-selectednode {
        outline: 2px solid rgb(97,118,101);
        outline-offset: 2px;
      }
    `}</style>
  </div>
);
};

export default RichTextEditor;
