'use client';

import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import CodeBlockLowlight from '@tiptap/extension-code-block-lowlight';
import { createLowlight } from 'lowlight';
import Image from '@tiptap/extension-image';
import Link from '@tiptap/extension-link';
import { useCallback } from 'react';

// Import các file ngôn ngữ từ thư viện highlight.js phục vụ cho hiển thị cú pháp (syntax highlighting) trong khối code
import javascript from 'highlight.js/lib/languages/javascript';
import typescript from 'highlight.js/lib/languages/typescript';
import html from 'highlight.js/lib/languages/xml';
import css from 'highlight.js/lib/languages/css';
import python from 'highlight.js/lib/languages/python';
import java from 'highlight.js/lib/languages/java';
import json from 'highlight.js/lib/languages/json';

// ✅ Khởi tạo instance lowlight hỗ trợ highlight mã nguồn
const lowlight = createLowlight();

// ✅ Đăng ký các cú pháp ngôn ngữ được hỗ trợ cho lowlight
lowlight.register('javascript', javascript);
lowlight.register('typescript', typescript);
lowlight.register('html', html);
lowlight.register('css', css);
lowlight.register('python', python);
lowlight.register('java', java);
lowlight.register('json', json);

/**
 * Component Editor - Bộ soạn thảo văn bản Rich Text (WYSIWYG) dựa trên TipTap Editor.
 * Hỗ trợ định dạng in đậm, in nghiêng, gạch ngang, tạo đề mục H1/H2/H3, danh sách, khối code có syntax highlight, liên kết URL.
 * 
 * @param {string} value - Chuỗi mã HTML biểu diễn nội dung hiện tại của Editor.
 * @param {function} onChange - Hàm callback gọi mỗi khi người dùng thay đổi nội dung soạn thảo. Nhận đầu vào là chuỗi HTML mới.
 */
export default function Editor({ value, onChange }) {
  // Cấu hình TipTap Editor qua hook useEditor
  const editor = useEditor({
    extensions: [
      StarterKit, // Chứa các chức năng cơ bản của trình soạn thảo văn bản (Bold, Italic, Paragraph, Blockquote...)
      CodeBlockLowlight.configure({
        lowlight, // Cấu hình phân tích cú pháp mã nguồn dùng lowlight
      }),
      Link.configure({
        openOnClick: false, // Không mở link liên kết khi click trực tiếp trong vùng soạn thảo
      }),
      Image.configure({
        inline: true, // Cho phép chèn ảnh trực tiếp cùng dòng văn bản
      }),
    ],
    editorProps: {
      attributes: {
        class: 'focus:outline-none focus:border-none', // Loại bỏ đường viền focus mặc định của trình duyệt
      },
    },
    content: value, // Gán nội dung mặc định ban đầu
    onUpdate: ({ editor }) => {
      // Gọi hàm onChange lên component cha để cập nhật state nội dung dưới dạng mã HTML
      onChange(editor.getHTML());
    },
    // Vô hiệu hóa immediatelyRender để tránh xung đột Hydration trên các nền tảng SSR như Next.js
    immediatelyRender: false
  });

  /**
   * Thiết lập chèn đường dẫn liên kết (Link URL) vào vùng văn bản đang bôi đen.
   * Sử dụng hàm prompt mặc định của trình duyệt để người dùng nhập URL.
   */
  const setLink = useCallback(() => {
    if (!editor) return;

    const previousUrl = editor.getAttributes('link').href;
    const url = window.prompt('URL', previousUrl);

    // Hủy bỏ nhập
    if (url === null) {
      return;
    }

    // Nếu để trống thì xóa bỏ liên kết
    if (url === '') {
      editor.chain().focus().extendMarkRange('link').unsetLink().run();
      return;
    }

    // Thiết lập / cập nhật liên kết mới
    editor.chain().focus().extendMarkRange('link').setLink({ href: url }).run();
  }, [editor]);

  // Nếu trình soạn thảo chưa khởi tạo xong thì không render giao diện
  if (!editor) {
    return null;
  }

  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden">
      {/* Thanh công cụ định dạng (Toolbar) */}
      <div className="bg-gray-50 border-b border-gray-200 p-2 flex items-center flex-wrap">
        {/* Nút Bold (In đậm) */}
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBold().run()}
          className={`p-1 rounded hover:bg-gray-200 mr-1 ${editor.isActive('bold') ? 'bg-gray-200' : ''}`}
          title="Bold"
        >
          <strong>B</strong>
        </button>
        {/* Nút Italic (In nghiêng) */}
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleItalic().run()}
          className={`p-1 rounded hover:bg-gray-200 mr-1 ${editor.isActive('italic') ? 'bg-gray-200' : ''}`}
          title="Italic"
        >
          <em>I</em>
        </button>
        {/* Nút Strike (Gạch ngang) */}
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleStrike().run()}
          className={`p-1 rounded hover:bg-gray-200 mr-1 ${editor.isActive('strike') ? 'bg-gray-200' : ''}`}
          title="Strike"
        >
          <span className="line-through">S</span>
        </button>
        <span className="mx-1 text-gray-300">|</span>
        
        {/* Các nút Tiêu đề (Heading) */}
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
          className={`p-1 rounded hover:bg-gray-200 mr-1 ${editor.isActive('heading', { level: 1 }) ? 'bg-gray-200' : ''}`}
          title="Heading 1"
        >
          <span className="font-bold">H1</span>
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
          className={`p-1 rounded hover:bg-gray-200 mr-1 ${editor.isActive('heading', { level: 2 }) ? 'bg-gray-200' : ''}`}
          title="Heading 2"
        >
          <span className="font-bold">H2</span>
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
          className={`p-1 rounded hover:bg-gray-200 mr-1 ${editor.isActive('heading', { level: 3 }) ? 'bg-gray-200' : ''}`}
          title="Heading 3"
        >
          <span className="font-bold">H3</span>
        </button>
        <span className="mx-1 text-gray-300">|</span>
        
        {/* Nút Danh sách (Lists) */}
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          className={`p-1 rounded hover:bg-gray-200 mr-1 ${editor.isActive('bulletList') ? 'bg-gray-200' : ''}`}
          title="Bullet List"
        >
          <span>•</span>
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          className={`p-1 rounded hover:bg-gray-200 mr-1 ${editor.isActive('orderedList') ? 'bg-gray-200' : ''}`}
          title="Ordered List"
        >
          <span>1.</span>
        </button>
        <span className="mx-1 text-gray-300">|</span>
        
        {/* Nút khối mã nguồn (Code Block) */}
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleCodeBlock().run()}
          className={`p-1 rounded hover:bg-gray-200 mr-1 ${editor.isActive('codeBlock') ? 'bg-gray-200' : ''}`}
          title="Code Block"
        >
          <span className="font-mono">{'{ }'}</span>
        </button>
        {/* Nút mã nội dòng (Inline Code) */}
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleCode().run()}
          className={`p-1 rounded hover:bg-gray-200 mr-1 ${editor.isActive('code') ? 'bg-gray-200' : ''}`}
          title="Inline Code"
        >
          <span className="font-mono">`</span>
        </button>
        {/* Nút thêm liên kết Link */}
        <button
          type="button"
          onClick={setLink}
          className={`p-1 rounded hover:bg-gray-200 mr-1 ${editor.isActive('link') ? 'bg-gray-200' : ''}`}
          title="Link"
        >
          <span className="underline">Link</span>
        </button>
        <span className="mx-1 text-gray-300">|</span>
        
        {/* Nút Undo (Hoàn tác) */}
        <button
          type="button"
          onClick={() => editor.chain().focus().undo().run()}
          className="p-1 rounded hover:bg-gray-200 mr-1"
          title="Undo"
          disabled={!editor.can().undo()}
        >
          ↩
        </button>
        {/* Nút Redo (Làm lại) */}
        <button
          type="button"
          onClick={() => editor.chain().focus().redo().run()}
          className="p-1 rounded hover:bg-gray-200 mr-1"
          title="Redo"
          disabled={!editor.can().redo()}
        >
          ↪
        </button>
      </div>
      
      {/* Vùng hiển thị nội dung nhập liệu thực tế của TipTap */}
      <EditorContent 
        editor={editor} 
        className="prose max-w-full h-full p-4 min-h-62 focus:outline-none" 
      />
    </div>
  );
}