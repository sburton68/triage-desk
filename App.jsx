import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Mail, Inbox, ListChecks, BarChart3, Plus, Trash2, Pencil, Check, X,
  Loader2, AlertTriangle, Search, Sparkles, Calendar, ArrowRight,
  CheckCircle2, RotateCcw, Ban, Download, Copy, Tag, RefreshCw,
} from 'lucide-react';

const STORAGE_KEY = 'triage-desk-data-v1';
const PRIORITIES = ['Urgent', 'High', 'Medium', 'Low'];
const STATUS_LIST = [
  { id: 'todo', label: 'To Do', accent: 'border-zinc-300' },
  { id: 'in-progress', label: 'In Progress', accent: 'border-teal-500' },
  { id: 'blocked', label: 'Blocked', accent: 'border-red-400' },
  { id: 'done', label: 'Done', accent: 'border-emerald-500' },
];

const SAMPLE_EMAIL = {
  sender: 'lena.ortiz@brightpath-client.com',
  subject: 'Re: Website redesign — status + a few asks',
  body: `Hi team,

Thanks for the update on the homepage mockups — they look great. A few things before we move forward:

1. Can someone send over the revised sitemap by end of day Friday? Legal wants to review it before the board meeting next Wednesday.
2. We still need the mobile navigation prototype approved. This is blocking the dev team from starting the build, so it's pretty urgent — ideally today or tomorrow.
3. Please loop in our SEO consultant on the URL structure changes before anything goes live.
4. Low priority, but whenever you get a chance: can you update the shared drive with the latest brand guidelines? A couple of people mentioned they're working off an old version.

Let me know if any of this needs to shift given your current workload.

Thanks,
Lena`,
};

function uid() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
  return 'id-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
}

function emptyTaskForm() {
  return { title: '', description: '', priority: 'Medium', dueDate: '', project: 'General', status: 'todo' };
}

function priorityClasses(p) {
  switch (p) {
    case 'Urgent': return 'bg-red-700 text-white border-2 border-red-700';
    case 'High': return 'bg-white text-orange-700 border-2 border-orange-500';
    case 'Medium': return 'bg-white text-amber-700 border-2 border-amber-500';
    default: return 'bg-white text-zinc-500 border-2 border-zinc-300';
  }
}

function isOverdue(task) {
  if (!task.dueDate || task.status === 'done') return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(task.dueDate + 'T00:00:00');
  return due < today;
}

function formatDate(d) {
  if (!d) return null;
  const date = new Date(d + 'T00:00:00');
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function formatStampDate(iso) {
  const d = new Date(iso);
  return d.toLocaleDateString(undefined, { day: '2-digit', month: 'short' }).toUpperCase();
}

function getNextActions(status) {
  switch (status) {
    case 'todo':
      return [
        { status: 'in-progress', label: 'Start', icon: <ArrowRight className="h-3 w-3" /> },
        { status: 'done', label: 'Done', icon: <CheckCircle2 className="h-3 w-3" /> },
      ];
    case 'in-progress':
      return [
        { status: 'blocked', label: 'Block', icon: <Ban className="h-3 w-3" /> },
        { status: 'done', label: 'Done', icon: <CheckCircle2 className="h-3 w-3" /> },
        { status: 'todo', label: 'Back', icon: <RotateCcw className="h-3 w-3" /> },
      ];
    case 'blocked':
      return [
        { status: 'in-progress', label: 'Resume', icon: <ArrowRight className="h-3 w-3" /> },
        { status: 'todo', label: 'Back', icon: <RotateCcw className="h-3 w-3" /> },
      ];
    case 'done':
      return [
        { status: 'todo', label: 'Reopen', icon: <RotateCcw className="h-3 w-3" /> },
      ];
    default:
      return [];
  }
}

function TaskCard({ task, onEdit, onDelete, onSetStatus, onSetPriority, confirmDelete, onRequestDelete, onCancelDelete }) {
  const overdue = isOverdue(task);
  const nextActions = getNextActions(task.status);
  return (
    <div className="bg-white rounded-lg border border-zinc-200 p-3.5 space-y-2.5 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm font-medium text-zinc-800 leading-snug">{task.title}</p>
        <select
          value={task.priority}
          onChange={(e) => onSetPriority(task.id, e.target.value)}
          className={`text-xs rounded px-1.5 py-0.5 shrink-0 font-mono uppercase tracking-wide focus:outline-none ${priorityClasses(task.priority)}`}
        >
          {PRIORITIES.map((p) => (
            <option key={p} value={p}>{p}</option>
          ))}
        </select>
      </div>
      {task.description && <p className="text-xs text-zinc-500 leading-relaxed">{task.description}</p>}
      <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
        <span className="bg-zinc-50 border border-zinc-200 rounded px-2 py-0.5 text-zinc-500 flex items-center gap-1">
          <Tag className="h-3 w-3" /> {task.project}
        </span>
        {task.dueDate && (
          <span className={`flex items-center gap-1 ${overdue ? 'text-red-600 font-medium' : ''}`}>
            <Calendar className="h-3 w-3" /> {formatDate(task.dueDate)}{overdue ? ' (overdue)' : ''}
          </span>
        )}
        {task.sourceSubject && (
          <span className="flex items-center gap-1 truncate max-w-[140px]" title={task.sourceSubject}>
            <Mail className="h-3 w-3" /> {task.sourceSubject}
          </span>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-1.5 pt-1">
        {nextActions.map((a) => (
          <button
            key={a.status}
            onClick={() => onSetStatus(task.id, a.status)}
            className="text-xs flex items-center gap-1 bg-zinc-50 hover:bg-zinc-100 text-zinc-600 rounded px-2 py-1 transition focus:outline-none focus:ring-2 focus:ring-teal-600"
          >
            {a.icon} {a.label}
          </button>
        ))}
        <button onClick={() => onEdit(task)} className="text-zinc-300 hover:text-zinc-600 ml-auto focus:outline-none">
          <Pencil className="h-3.5 w-3.5" />
        </button>
        {confirmDelete ? (
          <span className="text-xs flex items-center gap-1.5">
            <button onClick={() => onDelete(task.id)} className="text-red-600 font-medium">Delete</button>
            <button onClick={onCancelDelete} className="text-zinc-400">Cancel</button>
          </span>
        ) : (
          <button onClick={() => onRequestDelete(task.id)} className="text-zinc-300 hover:text-red-500 focus:outline-none">
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}

function TaskRow({ task, onToggleDone, onEdit, onDelete, onSetPriority, confirmDelete, onRequestDelete, onCancelDelete }) {
  const overdue = isOverdue(task);
  const done = task.status === 'done';
  return (
    <div className="flex items-center gap-3 px-4 py-3">
      <button
        onClick={onToggleDone}
        className={`h-5 w-5 rounded-full border flex items-center justify-center shrink-0 focus:outline-none ${done ? 'bg-emerald-600 border-emerald-600 text-white' : 'border-zinc-300'}`}
      >
        {done && <Check className="h-3 w-3" />}
      </button>
      <div className="min-w-0 flex-1">
        <p className={`text-sm ${done ? 'line-through text-zinc-400' : 'text-zinc-800'} truncate`}>{task.title}</p>
        {task.dueDate && (
          <p className={`text-xs ${overdue && !done ? 'text-red-500' : 'text-zinc-400'}`}>
            {formatDate(task.dueDate)}{overdue && !done ? ' · overdue' : ''}
          </p>
        )}
      </div>
      <select
        value={task.priority}
        onChange={(e) => onSetPriority(task.id, e.target.value)}
        className={`text-xs rounded px-1.5 py-0.5 shrink-0 font-mono uppercase tracking-wide focus:outline-none ${priorityClasses(task.priority)}`}
      >
        {PRIORITIES.map((p) => (
          <option key={p} value={p}>{p}</option>
        ))}
      </select>
      <button onClick={() => onEdit(task)} className="text-zinc-300 hover:text-zinc-600 focus:outline-none">
        <Pencil className="h-3.5 w-3.5" />
      </button>
      {confirmDelete ? (
        <span className="text-xs flex items-center gap-1.5">
          <button onClick={() => onDelete(task.id)} className="text-red-600 font-medium">Delete</button>
          <button onClick={onCancelDelete} className="text-zinc-400">Cancel</button>
        </span>
      ) : (
        <button onClick={() => onRequestDelete(task.id)} className="text-zinc-300 hover:text-red-500 focus:outline-none">
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}

function StatCard({ label, value, accent }) {
  return (
    <div className={`bg-white rounded-lg border border-zinc-200 border-t-4 ${accent || 'border-t-zinc-300'} p-4 text-center`}>
      <p className="text-3xl font-serif font-semibold text-zinc-800">{value ?? 0}</p>
      <p className="text-xs text-zinc-500 mt-1 font-mono uppercase tracking-wide">{label}</p>
    </div>
  );
}

export default function EmailTaskOrganizer() {
  const [loaded, setLoaded] = useState(false);
  const [emails, setEmails] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [activeTab, setActiveTab] = useState('inbox');
  const [tasksView, setTasksView] = useState('board');

  const [emailForm, setEmailForm] = useState({ sender: '', subject: '', body: '' });
  const [extractingId, setExtractingId] = useState(null);
  const [expandedEmailId, setExpandedEmailId] = useState(null);

  const [showTaskForm, setShowTaskForm] = useState(false);
  const [editingTaskId, setEditingTaskId] = useState(null);
  const [taskForm, setTaskForm] = useState(emptyTaskForm());

  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [projectFilter, setProjectFilter] = useState('All');
  const [hideDone, setHideDone] = useState(false);

  const [confirmDeleteTaskId, setConfirmDeleteTaskId] = useState(null);
  const [confirmDeleteEmailId, setConfirmDeleteEmailId] = useState(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  const [showExport, setShowExport] = useState(false);
  const [copied, setCopied] = useState(false);
  const [banner, setBanner] = useState(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        setEmails(parsed.emails || []);
        setTasks(parsed.tasks || []);
      }
    } catch (e) {
      console.warn('Could not load saved data', e);
    } finally {
      setLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ emails, tasks }));
    } catch (e) {
      console.error('Failed to save', e);
    }
  }, [emails, tasks, loaded]);

  useEffect(() => {
    if (!banner) return;
    const t = setTimeout(() => setBanner(null), 5000);
    return () => clearTimeout(t);
  }, [banner]);

  const projects = useMemo(() => {
    const set = new Set(tasks.map((t) => t.project).filter(Boolean));
    return Array.from(set).sort();
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      if (hideDone && t.status === 'done') return false;
      if (priorityFilter !== 'All' && t.priority !== priorityFilter) return false;
      if (projectFilter !== 'All' && t.project !== projectFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        if (!t.title.toLowerCase().includes(q) && !(t.description || '').toLowerCase().includes(q)) return false;
      }
      return true;
    });
  }, [tasks, hideDone, priorityFilter, projectFilter, search]);

  const stats = useMemo(() => {
    const total = tasks.length;
    const byStatus = STATUS_LIST.reduce((acc, s) => {
      acc[s.id] = tasks.filter((t) => t.status === s.id).length;
      return acc;
    }, {});
    const overdue = tasks.filter(isOverdue).length;
    return { total, byStatus, overdue };
  }, [tasks]);

  function addEmail(e) {
    e.preventDefault();
    if (!emailForm.body.trim()) {
      setBanner({ type: 'error', text: 'Paste the email body before adding it to the queue.' });
      return;
    }
    const newEmail = {
      id: uid(),
      sender: emailForm.sender.trim() || 'Unknown sender',
      subject: emailForm.subject.trim() || '(no subject)',
      body: emailForm.body.trim(),
      addedAt: new Date().toISOString(),
      processed: false,
      taskCount: 0,
    };
    setEmails((prev) => [newEmail, ...prev]);
    setEmailForm({ sender: '', subject: '', body: '' });
  }

  function fillSample() {
    setEmailForm(SAMPLE_EMAIL);
  }

  function requestDeleteEmail(id) {
    setConfirmDeleteEmailId(id);
  }

  function deleteEmail(id) {
    setEmails((prev) => prev.filter((e) => e.id !== id));
    setConfirmDeleteEmailId(null);
  }

  const extractTasks = useCallback(async (email) => {
    setExtractingId(email.id);
    try {
      const prompt = `You are helping a project manager triage their inbox. Read this email and extract every actionable task, request, or follow-up.

Subject: ${email.subject}
From: ${email.sender}
Body:
${email.body}

Return ONLY a JSON array (no markdown, no code fences, no commentary). Each item must look like:
{"title": string (max 10 words, imperative), "description": string (1-2 sentences of context), "priority": "Urgent"|"High"|"Medium"|"Low", "dueDate": "YYYY-MM-DD" or null, "project": short label string}

Base priority on urgency and tone in the email, and infer dueDate from any date or deadline mentioned (assume the current year if only a day/month is given). If there are no actionable items, return [].`;

      const res = await fetch('/api/extract-tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, subject: email.subject, sender: email.sender, body: email.body }),
      });
      if (!res.ok) {
        const problem = await res.json().catch(() => ({}));
        throw new Error(problem.error || ('API error ' + res.status));
      }
      const data = await res.json();
      const raw = (data.text || '').trim();
      const cleaned = raw.replace(/```json/gi, '').replace(/```/g, '').trim();
      let parsed;
      try {
        parsed = JSON.parse(cleaned);
      } catch (parseErr) {
        const m = cleaned.match(/\[[\s\S]*\]/);
        if (!m) throw new Error('Could not parse response');
        parsed = JSON.parse(m[0]);
      }
      if (!Array.isArray(parsed)) throw new Error('Unexpected response shape');

      const newTasks = parsed.slice(0, 20).map((t) => ({
        id: uid(),
        title: (t.title || 'Untitled task').toString().slice(0, 120),
        description: (t.description || '').toString().slice(0, 500),
        priority: PRIORITIES.includes(t.priority) ? t.priority : 'Medium',
        dueDate: typeof t.dueDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(t.dueDate) ? t.dueDate : null,
        project: (t.project || 'General').toString().slice(0, 60),
        status: 'todo',
        sourceEmailId: email.id,
        sourceSubject: email.subject,
        createdAt: new Date().toISOString(),
      }));

      setTasks((prev) => [...newTasks, ...prev]);
      setEmails((prev) => prev.map((e) => (e.id === email.id ? { ...e, processed: true, taskCount: newTasks.length } : e)));
      setBanner(
        newTasks.length
          ? { type: 'success', text: `Extracted ${newTasks.length} task${newTasks.length === 1 ? '' : 's'} from "${email.subject}".` }
          : { type: 'info', text: `No action items found in "${email.subject}".` }
      );
    } catch (err) {
      setBanner({ type: 'error', text: "Couldn't pull tasks from that email automatically — add one manually below, or try again." });
    } finally {
      setExtractingId(null);
    }
  }, []);

  function addTaskFromEmail(email) {
    setTaskForm({ title: email.subject, description: '', priority: 'Medium', dueDate: '', project: 'General', status: 'todo', sourceEmailId: email.id, sourceSubject: email.subject });
    setEditingTaskId(null);
    setShowTaskForm(true);
    setActiveTab('tasks');
  }

  function openNewTaskForm() {
    setTaskForm(emptyTaskForm());
    setEditingTaskId(null);
    setShowTaskForm(true);
  }

  function openEditTaskForm(task) {
    setTaskForm({ title: task.title, description: task.description, priority: task.priority, dueDate: task.dueDate || '', project: task.project, status: task.status });
    setEditingTaskId(task.id);
    setShowTaskForm(true);
  }

  function saveTaskForm(e) {
    e.preventDefault();
    if (!taskForm.title.trim()) {
      setBanner({ type: 'error', text: 'Give the task a title before saving.' });
      return;
    }
    if (editingTaskId) {
      setTasks((prev) =>
        prev.map((t) =>
          t.id === editingTaskId
            ? { ...t, ...taskForm, title: taskForm.title.trim(), project: taskForm.project.trim() || 'General', dueDate: taskForm.dueDate || null }
            : t
        )
      );
    } else {
      setTasks((prev) => [
        {
          id: uid(),
          title: taskForm.title.trim(),
          description: (taskForm.description || '').trim(),
          priority: taskForm.priority,
          dueDate: taskForm.dueDate || null,
          project: taskForm.project.trim() || 'General',
          status: taskForm.status || 'todo',
          sourceEmailId: taskForm.sourceEmailId || null,
          sourceSubject: taskForm.sourceSubject || null,
          createdAt: new Date().toISOString(),
        },
        ...prev,
      ]);
    }
    setShowTaskForm(false);
    setEditingTaskId(null);
    setTaskForm(emptyTaskForm());
  }

  function setTaskStatus(id, status) {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, status } : t)));
  }

  function setTaskPriority(id, priority) {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, priority } : t)));
  }

  function requestDeleteTask(id) {
    setConfirmDeleteTaskId(id);
  }

  function deleteTask(id) {
    setTasks((prev) => prev.filter((t) => t.id !== id));
    setConfirmDeleteTaskId(null);
  }

  async function clearAllData() {
    setEmails([]);
    setTasks([]);
    setConfirmClearAll(false);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (e) {
      // ignore
    }
    setBanner({ type: 'info', text: 'Cleared every email and task from the desk.' });
  }

  function buildMarkdown() {
    let md = `# Task list — exported ${new Date().toLocaleDateString()}\n\n`;
    STATUS_LIST.forEach((s) => {
      const items = tasks.filter((t) => t.status === s.id);
      md += `## ${s.label} (${items.length})\n`;
      if (items.length === 0) {
        md += `_Nothing here._\n\n`;
      } else {
        items.forEach((t) => {
          const due = t.dueDate ? ` — due ${t.dueDate}` : '';
          md += `- [${t.status === 'done' ? 'x' : ' '}] **${t.title}** (${t.priority}, ${t.project})${due}\n`;
          if (t.description) md += `  ${t.description}\n`;
        });
        md += `\n`;
      }
    });
    return md;
  }

  async function copyExport() {
    const text = buildMarkdown();
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (e) {
      setBanner({ type: 'error', text: 'Copy failed — select the text in the box and copy it manually.' });
    }
  }

  if (!loaded) {
    return (
      <div className="min-h-[400px] flex items-center justify-center text-zinc-400 bg-zinc-100">
        <Loader2 className="h-5 w-5 animate-spin mr-2" /> Setting up the desk…
      </div>
    );
  }

  const tabs = [
    { id: 'inbox', label: 'Inbox', icon: Inbox, badge: emails.filter((e) => !e.processed).length },
    { id: 'tasks', label: 'Tasks', icon: ListChecks, badge: stats.total - (stats.byStatus.done || 0) },
    { id: 'summary', label: 'Summary', icon: BarChart3, badge: 0 },
  ];

  return (
    <div className="min-h-screen bg-zinc-100 text-zinc-900" style={{ fontFamily: 'ui-sans-serif, system-ui, sans-serif' }}>
      <div className="bg-zinc-900 text-zinc-50">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5 flex items-center justify-between gap-4">
          <div>
            <p className="font-mono text-xs tracking-widest text-teal-400 uppercase mb-1">Email → Action Items</p>
            <h1 className="font-serif text-2xl sm:text-3xl tracking-tight">The Triage Desk</h1>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => setShowExport(true)}
              className="flex items-center gap-1.5 text-sm border border-zinc-700 text-zinc-200 rounded px-3 py-1.5 hover:bg-zinc-800 transition focus:outline-none focus:ring-2 focus:ring-teal-500"
            >
              <Download className="h-3.5 w-3.5" /> <span className="hidden sm:inline">Export</span>
            </button>
            <button
              onClick={() => setConfirmClearAll(true)}
              className="flex items-center gap-1.5 text-sm border border-zinc-700 text-zinc-200 rounded px-3 py-1.5 hover:bg-zinc-800 transition focus:outline-none focus:ring-2 focus:ring-teal-500"
            >
              <RefreshCw className="h-3.5 w-3.5" /> <span className="hidden sm:inline">Reset</span>
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6">
        <div className="flex gap-1 border-b border-zinc-200 mb-6">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition focus:outline-none ${
                activeTab === tab.id ? 'border-teal-700 text-teal-700' : 'border-transparent text-zinc-500 hover:text-zinc-700'
              }`}
            >
              <tab.icon className="h-4 w-4" />
              {tab.label}
              {!!tab.badge && (
                <span className="ml-1 text-xs bg-zinc-100 text-zinc-600 rounded-full px-1.5 py-0.5">{tab.badge}</span>
              )}
            </button>
          ))}
        </div>

        {banner && (
          <div
            className={`mb-5 flex items-center justify-between gap-3 rounded-lg border px-4 py-2.5 text-sm ${
              banner.type === 'error'
                ? 'bg-red-50 border-red-200 text-red-800'
                : banner.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-zinc-50 border-zinc-200 text-zinc-600'
            }`}
          >
            <span>{banner.text}</span>
            <button onClick={() => setBanner(null)} className="opacity-60 hover:opacity-100 focus:outline-none">
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {activeTab === 'inbox' && (
          <div className="grid md:grid-cols-2 gap-6">
            <form onSubmit={addEmail} className="bg-white rounded-lg border border-zinc-200 p-5 space-y-3 h-fit">
              <div className="flex items-center justify-between">
                <h2 className="font-medium text-zinc-800">Paste an email</h2>
                <button
                  type="button"
                  onClick={fillSample}
                  className="text-xs text-teal-700 hover:underline flex items-center gap-1 focus:outline-none"
                >
                  <Sparkles className="h-3.5 w-3.5" /> Try an example
                </button>
              </div>
              <input
                value={emailForm.sender}
                onChange={(e) => setEmailForm((f) => ({ ...f, sender: e.target.value }))}
                placeholder="From (e.g. client@company.com)"
                className="w-full rounded border border-zinc-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
              <input
                value={emailForm.subject}
                onChange={(e) => setEmailForm((f) => ({ ...f, subject: e.target.value }))}
                placeholder="Subject"
                className="w-full rounded border border-zinc-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
              <textarea
                value={emailForm.body}
                onChange={(e) => setEmailForm((f) => ({ ...f, body: e.target.value }))}
                placeholder="Paste the email body here…"
                rows={8}
                className="w-full rounded border border-zinc-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600 resize-none"
              />
              <button
                type="submit"
                className="w-full flex items-center justify-center gap-2 bg-teal-700 text-white rounded py-2 text-sm font-medium hover:bg-teal-800 transition focus:outline-none focus:ring-2 focus:ring-teal-600 focus:ring-offset-1"
              >
                <Plus className="h-4 w-4" /> Add to inbox
              </button>
            </form>

            <div className="space-y-3">
              <h2 className="font-medium text-zinc-800">
                {emails.length} email{emails.length === 1 ? '' : 's'} in the queue
              </h2>
              {emails.length === 0 && (
                <div className="text-center text-zinc-400 border border-dashed border-zinc-300 rounded-lg py-12 bg-white">
                  <Inbox className="h-8 w-8 mx-auto mb-2 opacity-50" />
                  Nothing in the queue yet — paste an email to get started.
                </div>
              )}
              {emails.map((email) => (
                <div key={email.id} className="bg-white rounded-lg border border-zinc-200 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-medium text-zinc-800 truncate">{email.subject}</p>
                      <p className="text-xs text-zinc-500 truncate">{email.sender}</p>
                    </div>
                    <span className="inline-flex items-center rounded-full border border-dashed border-zinc-400 px-2 py-0.5 -rotate-1 font-mono uppercase tracking-wide text-zinc-500 text-xs bg-white shrink-0">
                      {formatStampDate(email.addedAt)}
                    </span>
                  </div>
                  {email.processed && (
                    <span className="inline-block mt-2 text-xs bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full px-2 py-0.5">
                      {email.taskCount} task{email.taskCount === 1 ? '' : 's'} pulled
                    </span>
                  )}
                  <button
                    onClick={() => setExpandedEmailId(expandedEmailId === email.id ? null : email.id)}
                    className="block text-xs text-zinc-400 hover:text-zinc-600 mt-2 focus:outline-none"
                  >
                    {expandedEmailId === email.id ? 'Hide body' : 'Show body'}
                  </button>
                  {expandedEmailId === email.id && (
                    <p className="text-sm text-zinc-600 whitespace-pre-wrap mt-2 bg-zinc-50 rounded p-3">{email.body}</p>
                  )}
                  <div className="flex flex-wrap items-center gap-2 mt-3">
                    <button
                      onClick={() => extractTasks(email)}
                      disabled={extractingId === email.id}
                      className="flex items-center gap-1.5 text-sm bg-teal-700 text-white rounded px-3 py-1.5 hover:bg-teal-800 disabled:opacity-60 transition focus:outline-none focus:ring-2 focus:ring-teal-600 focus:ring-offset-1"
                    >
                      {extractingId === email.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                      {extractingId === email.id ? 'Reading email…' : email.processed ? 'Re-extract tasks' : 'Extract tasks'}
                    </button>
                    <button
                      onClick={() => addTaskFromEmail(email)}
                      className="text-sm text-zinc-500 hover:text-zinc-700 px-2 py-1.5 focus:outline-none"
                    >
                      + Add manually
                    </button>
                    {confirmDeleteEmailId === email.id ? (
                      <span className="text-xs flex items-center gap-1.5 ml-auto">
                        Delete this email?
                        <button onClick={() => deleteEmail(email.id)} className="text-red-600 font-medium">Yes</button>
                        <button onClick={() => setConfirmDeleteEmailId(null)} className="text-zinc-400">No</button>
                      </span>
                    ) : (
                      <button
                        onClick={() => requestDeleteEmail(email.id)}
                        className="ml-auto text-zinc-300 hover:text-red-500 focus:outline-none"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'tasks' && (
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-4">
              <div className="relative flex-1 min-w-[180px]">
                <Search className="h-4 w-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search tasks…"
                  className="w-full pl-9 pr-3 py-2 rounded border border-zinc-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>
              <select
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value)}
                className="rounded border border-zinc-300 text-sm px-2 py-2 focus:outline-none focus:ring-2 focus:ring-teal-600"
              >
                <option value="All">All priorities</option>
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
              <select
                value={projectFilter}
                onChange={(e) => setProjectFilter(e.target.value)}
                className="rounded border border-zinc-300 text-sm px-2 py-2 focus:outline-none focus:ring-2 focus:ring-teal-600"
              >
                <option value="All">All projects</option>
                {projects.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
              <label className="flex items-center gap-1.5 text-sm text-zinc-600 px-1">
                <input type="checkbox" checked={hideDone} onChange={(e) => setHideDone(e.target.checked)} /> Hide done
              </label>
              <div className="flex items-center rounded border border-zinc-300 overflow-hidden ml-auto">
                <button
                  onClick={() => setTasksView('board')}
                  className={`px-3 py-2 text-sm focus:outline-none ${tasksView === 'board' ? 'bg-teal-700 text-white' : 'text-zinc-600'}`}
                >
                  Board
                </button>
                <button
                  onClick={() => setTasksView('list')}
                  className={`px-3 py-2 text-sm focus:outline-none ${tasksView === 'list' ? 'bg-teal-700 text-white' : 'text-zinc-600'}`}
                >
                  List
                </button>
              </div>
              <button
                onClick={openNewTaskForm}
                className="flex items-center gap-1.5 bg-zinc-900 text-white rounded px-3 py-2 text-sm hover:bg-zinc-800 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:ring-offset-1"
              >
                <Plus className="h-4 w-4" /> Add task
              </button>
            </div>

            {tasksView === 'board' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {STATUS_LIST.map((col) => {
                  const colTasks = filteredTasks.filter((t) => t.status === col.id);
                  return (
                    <div key={col.id} className={`bg-zinc-50 rounded-lg p-3 border-t-4 ${col.accent}`}>
                      <div className="flex items-center justify-between mb-3 px-1">
                        <h3 className="text-xs font-mono uppercase tracking-widest text-zinc-500">{col.label}</h3>
                        <span className="text-xs text-zinc-400">{colTasks.length}</span>
                      </div>
                      <div className="space-y-3">
                        {colTasks.length === 0 && <p className="text-xs text-zinc-400 text-center py-6">No tasks here</p>}
                        {colTasks.map((task) => (
                          <TaskCard
                            key={task.id}
                            task={task}
                            onEdit={openEditTaskForm}
                            onDelete={deleteTask}
                            onSetStatus={setTaskStatus}
                            onSetPriority={setTaskPriority}
                            confirmDelete={confirmDeleteTaskId === task.id}
                            onRequestDelete={requestDeleteTask}
                            onCancelDelete={() => setConfirmDeleteTaskId(null)}
                          />
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {tasksView === 'list' && (
              <div className="space-y-5">
                {projects
                  .filter((p) => projectFilter === 'All' || p === projectFilter)
                  .map((project) => {
                    const items = filteredTasks.filter((t) => t.project === project);
                    if (items.length === 0) return null;
                    return (
                      <div key={project}>
                        <h3 className="text-xs font-mono uppercase tracking-widest text-zinc-500 mb-2 flex items-center gap-1.5">
                          <Tag className="h-3.5 w-3.5" /> {project}
                        </h3>
                        <div className="bg-white rounded-lg border border-zinc-200 divide-y divide-zinc-100">
                          {items.map((task) => (
                            <TaskRow
                              key={task.id}
                              task={task}
                              onToggleDone={() => setTaskStatus(task.id, task.status === 'done' ? 'todo' : 'done')}
                              onEdit={openEditTaskForm}
                              onDelete={deleteTask}
                              onSetPriority={setTaskPriority}
                              confirmDelete={confirmDeleteTaskId === task.id}
                              onRequestDelete={requestDeleteTask}
                              onCancelDelete={() => setConfirmDeleteTaskId(null)}
                            />
                          ))}
                        </div>
                      </div>
                    );
                  })}
                {filteredTasks.length === 0 && (
                  <div className="text-center text-zinc-400 border border-dashed border-zinc-300 rounded-lg py-12 bg-white">
                    <ListChecks className="h-8 w-8 mx-auto mb-2 opacity-50" />
                    No tasks match these filters.
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {activeTab === 'summary' && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
              <StatCard label="Total" value={stats.total} accent="border-t-teal-700" />
              <StatCard label="To do" value={stats.byStatus.todo} accent="border-t-zinc-300" />
              <StatCard label="In progress" value={stats.byStatus['in-progress']} accent="border-t-teal-500" />
              <StatCard label="Blocked" value={stats.byStatus.blocked} accent="border-t-red-400" />
              <StatCard label="Done" value={stats.byStatus.done} accent="border-t-emerald-500" />
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="bg-white rounded-lg border border-zinc-200 p-4">
                <h3 className="text-xs font-mono uppercase tracking-widest text-zinc-500 mb-3">Overdue ({stats.overdue})</h3>
                {tasks.filter(isOverdue).length === 0 ? (
                  <p className="text-sm text-zinc-400">Nothing overdue — nice work.</p>
                ) : (
                  <ul className="space-y-2">
                    {tasks.filter(isOverdue).slice(0, 6).map((t) => (
                      <li key={t.id} className="flex items-center justify-between text-sm">
                        <span className="truncate">{t.title}</span>
                        <span className="text-xs text-red-500 shrink-0 ml-2">{formatDate(t.dueDate)}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div className="bg-white rounded-lg border border-zinc-200 p-4">
                <h3 className="text-xs font-mono uppercase tracking-widest text-zinc-500 mb-3">By project</h3>
                {projects.length === 0 ? (
                  <p className="text-sm text-zinc-400">No projects yet.</p>
                ) : (
                  <ul className="space-y-2">
                    {projects.map((p) => {
                      const count = tasks.filter((t) => t.project === p).length;
                      const doneCount = tasks.filter((t) => t.project === p && t.status === 'done').length;
                      return (
                        <li key={p} className="flex items-center justify-between text-sm">
                          <span className="truncate">{p}</span>
                          <span className="text-xs text-zinc-400 shrink-0 ml-2">{doneCount}/{count} done</span>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {showTaskForm && (
        <div className="fixed inset-0 bg-zinc-900/40 flex items-center justify-center p-4 z-50">
          <form onSubmit={saveTaskForm} className="bg-white rounded-lg p-5 w-full max-w-md space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-lg text-zinc-800">{editingTaskId ? 'Edit task' : 'New task'}</h3>
              <button
                type="button"
                onClick={() => {
                  setShowTaskForm(false);
                  setEditingTaskId(null);
                }}
                className="focus:outline-none"
              >
                <X className="h-4 w-4 text-zinc-400" />
              </button>
            </div>
            <input
              value={taskForm.title}
              onChange={(e) => setTaskForm((f) => ({ ...f, title: e.target.value }))}
              placeholder="Task title"
              className="w-full rounded border border-zinc-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
            <textarea
              value={taskForm.description}
              onChange={(e) => setTaskForm((f) => ({ ...f, description: e.target.value }))}
              placeholder="Details (optional)"
              rows={3}
              className="w-full rounded border border-zinc-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600 resize-none"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={taskForm.priority}
                onChange={(e) => setTaskForm((f) => ({ ...f, priority: e.target.value }))}
                className="rounded border border-zinc-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
              >
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
              <input
                type="date"
                value={taskForm.dueDate}
                onChange={(e) => setTaskForm((f) => ({ ...f, dueDate: e.target.value }))}
                className="rounded border border-zinc-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>
            <input
              value={taskForm.project}
              onChange={(e) => setTaskForm((f) => ({ ...f, project: e.target.value }))}
              placeholder="Project / category"
              className="w-full rounded border border-zinc-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
            <button
              type="submit"
              className="w-full bg-teal-700 text-white rounded py-2 text-sm font-medium hover:bg-teal-800 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:ring-offset-1"
            >
              {editingTaskId ? 'Save changes' : 'Add task'}
            </button>
          </form>
        </div>
      )}

      {showExport && (
        <div className="fixed inset-0 bg-zinc-900/40 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg p-5 w-full max-w-lg space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-lg text-zinc-800">Export task list</h3>
              <button onClick={() => setShowExport(false)} className="focus:outline-none">
                <X className="h-4 w-4 text-zinc-400" />
              </button>
            </div>
            <textarea
              readOnly
              value={buildMarkdown()}
              rows={12}
              className="w-full rounded border border-zinc-300 px-3 py-2 text-xs font-mono resize-none focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
            <button
              onClick={copyExport}
              className="w-full flex items-center justify-center gap-2 bg-zinc-900 text-white rounded py-2 text-sm font-medium hover:bg-zinc-800 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:ring-offset-1"
            >
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />} {copied ? 'Copied!' : 'Copy to clipboard'}
            </button>
          </div>
        </div>
      )}

      {confirmClearAll && (
        <div className="fixed inset-0 bg-zinc-900/40 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg p-5 w-full max-w-sm space-y-3 text-center">
            <AlertTriangle className="h-8 w-8 text-amber-500 mx-auto" />
            <p className="text-sm text-zinc-600">This clears every email and task on the desk. It can't be undone.</p>
            <div className="flex gap-2">
              <button
                onClick={() => setConfirmClearAll(false)}
                className="flex-1 border border-zinc-200 rounded py-2 text-sm focus:outline-none"
              >
                Cancel
              </button>
              <button
                onClick={clearAllData}
                className="flex-1 bg-red-700 text-white rounded py-2 text-sm focus:outline-none"
              >
                Delete everything
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
