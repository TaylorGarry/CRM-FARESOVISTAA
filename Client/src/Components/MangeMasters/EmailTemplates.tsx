import { formatPacificDate } from '../../utils/pacificTime';
import React, { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { emailTemplateApi } from '../../services/masterApi';
import { type EmailTemplate } from '../../types/master';
import { MasterTable } from './MasterTable';
import { StatusBadge } from './StatusBadge';

type TemplateTypeOption = 'New booking' | 'Cancellation' | 'Ticket Change';

interface FormData {
  tamplate_name: string;
  Template_Type: TemplateTypeOption;
  email_sub: string;
  email_body: string;
  status: 'Enabled' | 'Disabled';
}

const initialFormData: FormData = {
  tamplate_name: '',
  Template_Type: 'New booking',
  email_sub: '',
  email_body: '',
  status: 'Enabled',
};

/* ============================================================
   Rich Text Editor
   ============================================================ */
interface RichEditorProps {
  value: string;
  onChange: (html: string) => void;
}

const RichEditor: React.FC<RichEditorProps> = ({ value, onChange }) => {
  const editorRef = useRef<HTMLDivElement>(null);

  // Load initial content once on mount (and only when switching records)
  useEffect(() => {
    if (editorRef.current && editorRef.current.innerHTML !== value) {
      editorRef.current.innerHTML = value || '';
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value === '' ? '' : undefined]); // only reset when cleared externally

  const exec = (cmd: string, arg?: string) => {
    document.execCommand(cmd, false, arg);
    if (editorRef.current) onChange(editorRef.current.innerHTML);
    editorRef.current?.focus();
  };

  const insertText = (text: string) => {
    exec('insertText', text);
  };

  const ToolBtn: React.FC<{ onClick: () => void; title: string; children: React.ReactNode }> = ({
    onClick,
    title,
    children,
  }) => (
    <button
      type="button"
      title={title}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className="inline-flex items-center justify-center px-2 h-8 min-w-8 text-[12px] font-semibold rounded-md
                 border border-slate-200 bg-white text-slate-600
                 hover:bg-sky-50 hover:text-sky-700 hover:border-sky-300
                 active:scale-[0.97] transition-all"
    >
      {children}
    </button>
  );

  const Divider = () => <span className="w-px h-5 bg-slate-200 mx-0.5 shrink-0" />;

  const selectCls =
    'px-2 h-8 text-[12px] rounded-md border border-slate-200 bg-white text-slate-600 font-medium ' +
    'hover:border-sky-300 hover:text-sky-700 focus:outline-none focus:ring-2 focus:ring-sky-500 transition-colors';

  return (
    <div className="border border-slate-300 rounded-xl overflow-hidden bg-white focus-within:ring-2 focus-within:ring-sky-500 focus-within:border-sky-500 transition-shadow">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-1 p-2 bg-slate-50/80 border-b border-slate-200">
        <ToolBtn title="Undo" onClick={() => exec('undo')}>↶</ToolBtn>
        <ToolBtn title="Redo" onClick={() => exec('redo')}>↷</ToolBtn>
        <Divider />

        <ToolBtn title="Bold" onClick={() => exec('bold')}><b>B</b></ToolBtn>
        <ToolBtn title="Italic" onClick={() => exec('italic')}><i>I</i></ToolBtn>
        <ToolBtn title="Underline" onClick={() => exec('underline')}><u>U</u></ToolBtn>
        <ToolBtn title="Strike" onClick={() => exec('strikeThrough')}><s>S</s></ToolBtn>
        <Divider />

        <ToolBtn title="Align left" onClick={() => exec('justifyLeft')}>⯇</ToolBtn>
        <ToolBtn title="Align center" onClick={() => exec('justifyCenter')}>≡</ToolBtn>
        <ToolBtn title="Align right" onClick={() => exec('justifyRight')}>⯈</ToolBtn>
        <ToolBtn title="Justify" onClick={() => exec('justifyFull')}>☰</ToolBtn>
        <Divider />

        <ToolBtn title="Bullet list" onClick={() => exec('insertUnorderedList')}>• List</ToolBtn>
        <ToolBtn title="Numbered list" onClick={() => exec('insertOrderedList')}>1. List</ToolBtn>
        <Divider />

        <ToolBtn title="Insert link" onClick={() => {
          const url = window.prompt('Enter URL:');
          if (url) exec('createLink', url);
        }}>🔗</ToolBtn>
        <ToolBtn title="Remove link" onClick={() => exec('unlink')}>⛓️‍💥</ToolBtn>
        <ToolBtn title="Horizontal rule" onClick={() => exec('insertHorizontalRule')}>—</ToolBtn>

        <select
          onChange={(e) => exec('formatBlock', e.target.value)}
          className={selectCls}
          defaultValue=""
        >
          <option value="" disabled>Format</option>
          <option value="P">Paragraph</option>
          <option value="H1">Heading 1</option>
          <option value="H2">Heading 2</option>
          <option value="H3">Heading 3</option>
          <option value="BLOCKQUOTE">Quote</option>
        </select>

        <select
          onChange={(e) => exec('fontName', e.target.value)}
          className={selectCls}
          defaultValue=""
        >
          <option value="" disabled>Font</option>
          <option value="Arial">Arial</option>
          <option value="Georgia">Georgia</option>
          <option value="Courier New">Courier</option>
          <option value="Verdana">Verdana</option>
        </select>

        <select
          onChange={(e) => exec('fontSize', e.target.value)}
          className={selectCls}
          defaultValue=""
        >
          <option value="" disabled>Size</option>
          <option value="1">Small</option>
          <option value="3">Normal</option>
          <option value="5">Large</option>
          <option value="7">Huge</option>
        </select>

        <Divider />

        {/* Quick-insert variables */}
        <span className="text-[11px] text-slate-500 font-medium mx-1 shrink-0">Insert:</span>
        <ToolBtn title="Insert [PNR]" onClick={() => insertText('[PNR]')}>PNR</ToolBtn>
        <ToolBtn title="Insert [PAX]" onClick={() => insertText('[PAX]')}>PAX</ToolBtn>
        <ToolBtn title="Insert [STATUS]" onClick={() => insertText('[STATUS]')}>STATUS</ToolBtn>
        <ToolBtn title="Insert [ITINERARY]" onClick={() => insertText('[ITINERARY]')}>ITINERARY</ToolBtn>
      </div>

      {/* Editable area — fixed height, scrolls inside */}
      <div className="h-[360px] overflow-hidden">
        <div
          ref={editorRef}
          contentEditable
          suppressContentEditableWarning
          onInput={(e) => onChange((e.target as HTMLDivElement).innerHTML)}
          className="w-full h-full overflow-y-auto overflow-x-hidden p-4 text-sm text-slate-800
                     focus:outline-none break-words"
          style={{ lineHeight: 1.6, wordBreak: 'break-word', overflowWrap: 'anywhere' }}
        />
      </div>
    </div>
  );
};

/* ============================================================
   Main Component
   ============================================================ */
const inputCls =
  'w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg bg-white text-slate-800 placeholder:text-slate-400 ' +
  'hover:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500 transition-colors';
const labelCls = 'block text-[12px] sm:text-[13px] font-semibold text-slate-700 mb-1.5';

export const EmailTemplates: React.FC = () => {
  const [data, setData] = useState<EmailTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState<FormData>(initialFormData);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Pagination
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const [total, setTotal] = useState(0);

  // Delete modal
  const [deleteTarget, setDeleteTarget] = useState<EmailTemplate | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await emailTemplateApi.getAll({ page, limit: perPage });
      if (res.data.success) { setData(res.data.data); setTotal(res.data.total || res.data.data.length); }
    } catch {
      toast.error('Failed to fetch email templates');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, [page, perPage]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const res = editingId
        ? await emailTemplateApi.update(editingId, formData)
        : await emailTemplateApi.create(formData);
      if (res.data.success) {
        toast.success(editingId ? 'Updated successfully' : 'Created successfully');
        resetForm();
        await fetchData();
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to save');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEdit = (r: EmailTemplate) => {
    setEditingId(r._id);
    setFormData({
      tamplate_name: r.tamplate_name,
      Template_Type: r.Template_Type as TemplateTypeOption,
      email_sub: r.email_sub,
      email_body: r.email_body,
      status: r.status,
    });
    setShowForm(true);
  };

  // ===== Delete modal =====
  const openDeleteModal = (record: EmailTemplate) => setDeleteTarget(record);
  const closeDeleteModal = () => {
    if (isDeleting) return;
    setDeleteTarget(null);
  };
  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      const res = await emailTemplateApi.delete(deleteTarget._id);
      if (res.data.success) {
        toast.success('Deleted successfully');
        setDeleteTarget(null);
        await fetchData();
      }
    } catch {
      toast.error('Failed to delete');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleToggleStatus = async (id: string, s: string) => {
    try {
      const res = await emailTemplateApi.toggleStatus(id, s);
      if (res.data.success) {
        toast.success('Status updated');
        await fetchData();
      }
    } catch {
      toast.error('Failed to update status');
    }
  };

  const resetForm = () => {
    setShowForm(false);
    setEditingId(null);
    setFormData(initialFormData);
  };

  // ===== Pagination computation =====
  const pageCount = Math.max(1, Math.ceil(total / perPage));
  const currentPage = Math.min(page, pageCount);
  const visibleData = data;
  const firstVisible = total ? (currentPage - 1) * perPage + 1 : 0;
  const lastVisible = Math.min(currentPage * perPage, total);
  
const columns = [
  {
    key: 'tamplate_name',
    label: 'Template Name',
    render: (v: string) => <span className="font-semibold text-black">{v}</span>,
  },
  {
    key: 'Template_Type',
    label: 'Type',
    render: (v: string) => (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[rgb(97,118,101)]/10 text-black border border-[rgb(97,118,101)]/20">
        {v || '-'}
      </span>
    ),
  },
  {
    key: 'email_sub',
    label: 'Subject',
    render: (v: string) => <span className="text-black">{v || '-'}</span>,
  },
  {
    key: 'add_by',
    label: 'Added By',
    render: (v: any) => {
      if (!v) return <span className="text-black/50">-</span>;
      if (typeof v === 'object' && v !== null) {
        return <span className="text-black">{v.user_name || v.name || v.email || '-'}</span>;
      }
      if (v === '0' || v === 0) return <span className="text-black">Admin</span>;
      return <span className="text-black">{String(v)}</span>;
    },
  },
  {
    key: 'add_date',
    label: 'Add Date',
    render: (v: string) => (
      <span className="text-black whitespace-nowrap">
        {v ? formatPacificDate(v) : '-'}
      </span>
    ),
  },
  {
    key: 'status',
    label: 'Status',
    render: (v: string, r: EmailTemplate) => (
      <StatusBadge
        status={v as 'Enabled' | 'Disabled'}
        onToggle={() => handleToggleStatus(r._id, v)}
        showToggle
      />
    ),
  },
];

const actions = (r: EmailTemplate) => (
  <>
    <button
      onClick={() => handleEdit(r)}
      className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-[rgb(97,118,101)] hover:bg-gray-100 active:scale-95 transition"
      title="Edit"
    >
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
      </svg>
    </button>
    <button
      onClick={() => openDeleteModal(r)}
      className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-red-600 hover:bg-red-50 active:scale-95 transition"
      title="Delete"
    >
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
      </svg>
    </button>
  </>
);

return (
  <div className="p-4 sm:p-6">

    {/* ---------- Page header ---------- */}
    <div className="rounded-lg bg-white border border-gray-200 p-4 sm:p-6 mb-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-start gap-3 min-w-0">
          <span className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-[rgb(97,118,101)]/10 text-[rgb(97,118,101)] shrink-0">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
            </svg>
          </span>
          <div className="min-w-0">
            <h1 className="text-lg sm:text-2xl font-semibold text-black leading-tight">Email Template</h1>
            <p className="text-[12px] sm:text-sm text-black/60 mt-0.5">
              Manage reusable email templates
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[rgb(97,118,101)]/10 border border-[rgb(97,118,101)]/20 px-3 py-1 text-[11px] font-medium text-black">
            <span className="inline-block w-1.5 h-1.5 rounded-full bg-[rgb(97,118,101)]" />
            {total} {total === 1 ? 'record' : 'records'}
          </span>

          <button
            onClick={() => { resetForm(); setShowForm(!showForm); }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[13px] font-medium rounded-lg
                       bg-[rgb(97,118,101)] text-white
                       hover:bg-[rgb(80,100,85)] active:scale-[0.98] transition"
          >
            {showForm ? (
              <>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                </svg>
                Cancel
              </>
            ) : (
              <>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
                </svg>
                Add New
              </>
            )}
          </button>
        </div>
      </div>
    </div>

    {/* ===== Form ===== */}
    {showForm && (
      <div className="bg-white rounded-lg border border-gray-200 mb-5">
        <div className="h-0.5 w-full bg-[rgb(97,118,101)]" />

        <div className="p-4 sm:p-6">
          <div className="flex items-center gap-2.5 mb-4">
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[rgb(97,118,101)]/10 text-[rgb(97,118,101)] shrink-0">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
              </svg>
            </span>
            <h3 className="text-xs sm:text-sm font-semibold text-black uppercase tracking-wide">
              {editingId ? 'Edit Email Template' : 'Add New Email Template'}
            </h3>
          </div>

          <div className="border-t border-dashed border-gray-200 mb-5" />

          <form onSubmit={handleSubmit} className="space-y-4">

            {/* Row 1: Email Subject | Template Name */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>
                  Email Subject <span className="text-red-500">*</span>
                </label>
                <input
                  required
                  type="text"
                  value={formData.email_sub}
                  onChange={(e) => setFormData({ ...formData, email_sub: e.target.value })}
                  className={inputCls}
                  placeholder="Enter Email Subject"
                />
              </div>
              <div>
                <label className={labelCls}>
                  Template Name <span className="text-red-500">*</span>
                </label>
                <input
                  required
                  type="text"
                  value={formData.tamplate_name}
                  onChange={(e) => setFormData({ ...formData, tamplate_name: e.target.value })}
                  className={inputCls}
                  placeholder="Enter Template Name"
                />
              </div>
            </div>

            {/* Row 2: Email Body (rich editor) */}
            <div>
              <label className={labelCls}>
                Email Body <span className="text-red-500">*</span>
              </label>
              <RichEditor
                value={formData.email_body}
                onChange={(html) => setFormData({ ...formData, email_body: html })}
              />
              <div className="mt-2 p-3 bg-gray-50 rounded-lg border border-gray-200">
                <p className="text-[11px] uppercase tracking-wider font-medium text-black mb-1.5">
                  Available Variables
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-1.5 text-[11px] text-black">
                  {['[AGENCY_ADDRESS]', '[AGENCY_EMAIL]', '[AGENCY_PHONE]', '[PAX]', '[PNR]', '[STATUS]', '[ITINERARY]'].map((v) => (
                    <code key={v} className="px-1.5 py-0.5 rounded bg-white border border-gray-200 text-black font-mono">
                      {v}
                    </code>
                  ))}
                </div>
              </div>
            </div>

            {/* Row 3: Template Type | Status */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>
                  Template Type <span className="text-red-500">*</span>
                </label>
                <select
                  required
                  value={formData.Template_Type}
                  onChange={(e) => setFormData({ ...formData, Template_Type: e.target.value as TemplateTypeOption })}
                  className={inputCls}
                >
                  <option value="New booking">New booking</option>
                  <option value="Cancellation">Cancellation</option>
                  <option value="Ticket Change">Ticket Change</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>Status</label>
                <select
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
                  className={inputCls}
                >
                  <option value="Enabled">Enabled</option>
                  <option value="Disabled">Disabled</option>
                </select>
              </div>
            </div>

            {/* Actions */}
            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 pt-4 border-t border-gray-200">
              <button
                type="button"
                onClick={resetForm}
                className="w-full sm:w-auto inline-flex items-center justify-center px-5 py-2.5 border border-gray-200 text-black text-sm font-medium rounded-lg bg-white hover:bg-gray-50 active:scale-[0.98] transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5
                           bg-[rgb(97,118,101)] text-white text-sm font-medium rounded-lg
                           hover:bg-[rgb(80,100,85)] active:scale-[0.98] transition
                           disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSubmitting ? (
                  <>
                    <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    Saving...
                  </>
                ) : (
                  <>
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                    </svg>
                    {editingId ? 'Update' : 'Submit'}
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    )}

    <MasterTable
      columns={columns}
      data={visibleData}
      loading={loading}
      actions={actions}
      emptyMessage="No email templates found."
    />

    {/* ===== Pagination ===== */}
    {!loading && total > 0 && (
      <div className="mt-4 flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-3 px-4 py-3 bg-white border border-gray-200 rounded-lg">
        <div className="text-[12px] sm:text-[13px] text-black">
          Showing <span className="font-semibold text-black">{firstVisible}</span> to{' '}
          <span className="font-semibold text-black">{lastVisible}</span> of{' '}
          <span className="font-semibold text-black">{total}</span> records
        </div>

        <div className="flex flex-wrap items-center justify-between sm:justify-end gap-3 sm:gap-4">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setPage(currentPage - 1)}
              disabled={currentPage === 1}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[13px] font-medium text-black rounded-lg border border-gray-200
                         hover:bg-gray-50 hover:border-gray-300 transition
                         disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-transparent disabled:hover:border-gray-200"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
              </svg>
              <span className="hidden sm:inline">Previous</span>
            </button>

            <span className="inline-flex items-center justify-center min-w-8 h-8 px-2.5 rounded-lg bg-[rgb(97,118,101)] text-white text-[12px] font-semibold mx-1">
              {currentPage}
            </span>

            <button
              type="button"
              onClick={() => setPage(currentPage + 1)}
              disabled={currentPage === pageCount}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[13px] font-medium text-black rounded-lg border border-gray-200
                         hover:bg-gray-50 hover:border-gray-300 transition
                         disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-transparent disabled:hover:border-gray-200"
            >
              <span className="hidden sm:inline">Next</span>
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[13px] text-black">Rows:</span>
            <div className="relative">
              <select
                value={perPage}
                onChange={(e) => {
                  setPerPage(Number(e.target.value));
                  setPage(1);
                }}
                className="appearance-none pl-2.5 pr-7 py-1.5 text-[13px] text-black bg-white
                           border border-gray-200 rounded-lg hover:border-gray-300 cursor-pointer
                           focus:outline-none focus:ring-2 focus:ring-[rgb(97,118,101)]/30 transition"
              >
                {[10, 25, 50, 100].map((size) => (
                  <option key={size} value={size}>{size}</option>
                ))}
              </select>
              <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 text-xs">
                ▾
              </span>
            </div>
          </div>
        </div>
      </div>
    )}

    {/* ===== Delete Confirmation Modal ===== */}
    {deleteTarget && (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/50 px-4"
        onClick={closeDeleteModal}
      >
        <div
          className="w-full max-w-md bg-white rounded-lg border border-gray-200 shadow-xl overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="p-4 sm:p-5 border-b border-gray-200 bg-red-50">
            <div className="flex items-start gap-3">
              <span className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-red-100 text-red-600 shrink-0">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M12 9v2m0 4h.01M4.293 15.293A1 1 0 014 14.586V6a2 2 0 012-2h12a2 2 0 012 2v8.586a1 1 0 01-.293.707l-6 6a1 1 0 01-1.414 0l-6-6z" />
                </svg>
              </span>
              <div className="min-w-0">
                <h3 className="text-base sm:text-lg font-semibold text-black leading-tight">Delete Email Template</h3>
                <p className="text-[12px] text-black/60 mt-0.5">This action cannot be undone</p>
              </div>
            </div>
          </div>

          <div className="p-4 sm:p-5">
            <p className="text-sm text-black leading-relaxed">
              Are you sure you want to delete{' '}
              <span className="font-semibold text-black">{deleteTarget.tamplate_name}</span>?
            </p>
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 px-4 sm:px-5 py-3 border-t border-gray-200 bg-gray-50">
            <button
              type="button"
              onClick={closeDeleteModal}
              disabled={isDeleting}
              className="w-full sm:w-auto inline-flex items-center justify-center px-5 py-2 rounded-lg border border-gray-200 text-black bg-white text-sm font-medium hover:bg-gray-50 active:scale-[0.98] transition disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={confirmDelete}
              disabled={isDeleting}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2 rounded-lg bg-red-600 text-white text-sm font-medium
                         hover:bg-red-700 active:scale-[0.98] transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isDeleting ? (
                <>
                  <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  Deleting...
                </>
              ) : (
                'Confirm'
              )}
            </button>
          </div>
        </div>
      </div>
    )}
  </div>
);
};
