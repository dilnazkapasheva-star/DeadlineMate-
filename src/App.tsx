import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react';
import {
  ArrowUpRight, Bell, BookOpen, CalendarDays, Check, CheckCircle2, ChevronDown,
  Clock3, LayoutDashboard, ListTodo, MoreHorizontal, Pencil, Plus, Settings2,
  Sparkles, Target, Trash2, UserRound, X,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';

type Assignment = {
  id: string;
  subject: string;
  title: string;
  description: string;
  dueDate: string;
  dueTime: string;
  date: string;
  timeLeft: string;
  progress: string;
  accent: string;
  icon: string;
  completed: boolean;
  urgent?: boolean;
};

type AssignmentRow = { id: string; subject: string; title: string; description: string; due_date: string; due_time: string; completed: boolean; created_at: string };
type FormValues = { subject: string; title: string; description: string; dueDate: string; dueTime: string };

function getDateAfterDays(days: number) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

const sampleAssignments: Assignment[] = [
  { id: 'sample-1', subject: 'Архитектурное проектирование', title: 'Разработка фасада жилого комплекса', description: '', dueDate: getDateAfterDays(3), dueTime: '23:59', date: '', timeLeft: '', progress: 'В процессе', accent: 'peach', icon: 'АП', completed: false, urgent: true },
  { id: 'sample-2', subject: 'Математика', title: 'Расчётно-графическая работа №2', description: '', dueDate: getDateAfterDays(7), dueTime: '18:00', date: '', timeLeft: '', progress: 'Не начато', accent: 'lavender', icon: 'М', completed: false },
  { id: 'sample-3', subject: 'История архитектуры', title: 'Эссе: архитектура модернизма', description: '', dueDate: getDateAfterDays(11), dueTime: '12:00', date: '', timeLeft: '', progress: 'Не начато', accent: 'blue', icon: 'ИА', completed: false },
];

const emptyForm: FormValues = { subject: '', title: '', description: '', dueDate: '', dueTime: '' };
const accentNames = ['peach', 'lavender', 'blue'];
const monthNames = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];

function getTimeLeft(dueDate: string, dueTime: string, now = Date.now()) {
  const difference = new Date(`${dueDate}T${dueTime}`).getTime() - now;
  if (difference <= 0) return 'Дедлайн пропущен';
  const days = Math.floor(difference / 86400000);
  const hours = Math.ceil((difference % 86400000) / 3600000);
  if (days > 0) return `${days} ${days === 1 ? 'день' : days < 5 ? 'дня' : 'дней'}`;
  return `${hours || 1} ${hours === 1 ? 'час' : hours < 5 ? 'часа' : 'часов'}`;
}

function getTodayInputDate(date = new Date()) {
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return localDate.toISOString().slice(0, 10);
}

type Reminder = { id: string; title: string; subject: string; text: string; dueDate: string };

function getReminder(assignment: Assignment, now: Date): Reminder | null {
  if (assignment.completed) return null;
  const due = new Date(`${assignment.dueDate}T${assignment.dueTime}`);
  const difference = due.getTime() - now.getTime();
  if (difference <= 0) return null;
  if (assignment.dueDate === getTodayInputDate(now)) return { id: `${assignment.id}-today`, title: assignment.title, subject: assignment.subject, text: 'Дедлайн сегодня', dueDate: assignment.dueDate };
  const daysLeft = Math.ceil(difference / 86400000);
  if (daysLeft <= 2) return { id: `${assignment.id}-2-days`, title: assignment.title, subject: assignment.subject, text: 'Дедлайн через 2 дня', dueDate: assignment.dueDate };
  if (daysLeft <= 5) return { id: `${assignment.id}-5-days`, title: assignment.title, subject: assignment.subject, text: 'Дедлайн через 5 дней', dueDate: assignment.dueDate };
  return null;
}

function formatDueDate(date: string, time: string) {
  const parsed = new Date(`${date}T${time}`);
  return `${parsed.getDate()} ${monthNames[parsed.getMonth()]}, ${time}`;
}

function rowToAssignment(row: AssignmentRow, index: number): Assignment {
  const initials = row.subject.split(' ').map((word) => word[0]).join('').slice(0, 2).toUpperCase();
  return { id: row.id, subject: row.subject, title: row.title, description: row.description, dueDate: row.due_date, dueTime: row.due_time, date: formatDueDate(row.due_date, row.due_time), timeLeft: getTimeLeft(row.due_date, row.due_time), progress: row.completed ? 'Выполнено' : 'Не начато', accent: accentNames[index % accentNames.length], icon: initials || 'З', completed: row.completed };
}

function StatCard({ icon, label, value, note, tone }: { icon: ReactNode; label: string; value: string; note: string; tone: string }) {
  return <div className="stat-card"><div className={`stat-icon ${tone}`}>{icon}</div><div className="stat-info"><span>{label}</span><strong>{value}</strong><small>{note}</small></div><ArrowUpRight className="stat-arrow" size={17} /></div>;
}

function AssignmentCard({ assignment, onEdit, onDelete, onToggleComplete }: { assignment: Assignment; onEdit: (assignment: Assignment) => void; onDelete: (assignment: Assignment) => void; onToggleComplete: (assignment: Assignment) => void }) {
  return <article className={`assignment-card ${assignment.completed ? 'completed-card' : ''}`}><div className={`assignment-mark ${assignment.accent}`}>{assignment.icon}</div><div className="assignment-content"><div className="assignment-topline"><span className="subject-label">{assignment.subject}</span><div className="card-actions"><button className="card-action edit-action" onClick={() => onEdit(assignment)}><Pencil size={13} />Редактировать</button><button className="card-action delete-action" onClick={() => onDelete(assignment)}><Trash2 size={13} />Удалить</button></div></div><h3>{assignment.title}</h3><div className="assignment-meta"><span><CalendarDays size={15} />{formatDueDate(assignment.dueDate, assignment.dueTime)}</span>{!assignment.completed && <span className={assignment.urgent ? 'urgent' : ''}><Clock3 size={15} />Осталось {assignment.timeLeft}</span>}</div><div className="assignment-footer"><span className={`status-dot ${assignment.completed ? 'done' : assignment.progress === 'В процессе' ? 'active' : ''}`} /> <span>{assignment.completed ? 'Выполнено' : assignment.progress}</span><div className="mini-progress"><i className={assignment.completed ? 'complete' : assignment.progress === 'В процессе' ? 'half' : ''} /></div><button className={`complete-button ${assignment.completed ? 'restore' : ''}`} onClick={() => onToggleComplete(assignment)}>{assignment.completed ? 'Вернуть в активные' : 'Отметить как выполненное'}</button></div></div></article>;
}

function AssignmentModal({ assignment, onClose, onSave }: { assignment?: Assignment; onClose: () => void; onSave: (values: FormValues) => Promise<void> }) {
  const [values, setValues] = useState<FormValues>(assignment ? { subject: assignment.subject, title: assignment.title, description: assignment.description, dueDate: assignment.dueDate, dueTime: assignment.dueTime } : emptyForm);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');
  const update = (field: keyof FormValues, value: string) => setValues((current) => ({ ...current, [field]: value }));
  const submit = async (event: FormEvent<HTMLFormElement>) => { event.preventDefault(); setError(''); setIsSaving(true); try { await onSave(values); } catch { setError('Не удалось сохранить изменения. Попробуйте ещё раз.'); } finally { setIsSaving(false); } };

  return <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><section className="modal-card" role="dialog" aria-modal="true" aria-labelledby="modal-title"><div className="modal-header"><div><span className="modal-kicker">{assignment ? 'РЕДАКТИРОВАНИЕ' : 'НОВОЕ ЗАДАНИЕ'}</span><h2 id="modal-title">{assignment ? 'Изменить учебную работу' : 'Добавить учебную работу'}</h2><p>{assignment ? 'Обнови детали задания и сохрани изменения.' : 'Заполни детали, чтобы ничего не упустить.'}</p></div><button className="modal-close" onClick={onClose} aria-label="Закрыть"><X size={19} /></button></div><form onSubmit={submit}><div className="form-grid"><label><span>Название предмета</span><input required value={values.subject} onChange={(event) => update('subject', event.target.value)} placeholder="Например, Математика" /></label><label><span>Название учебной работы</span><input required value={values.title} onChange={(event) => update('title', event.target.value)} placeholder="Например, РГР №2" /></label></div><label className="full-field"><span>Описание задания <em>необязательно</em></span><textarea value={values.description} onChange={(event) => update('description', event.target.value)} placeholder="Что именно нужно сделать?" rows={4} /></label><div className="form-grid"><label><span>Дата сдачи</span><input required type="date" value={values.dueDate} onChange={(event) => update('dueDate', event.target.value)} /></label><label><span>Время сдачи</span><input required type="time" value={values.dueTime} onChange={(event) => update('dueTime', event.target.value)} /></label></div>{error && <p className="form-error">{error}</p>}<div className="modal-actions"><button type="button" className="cancel-button" onClick={onClose}>Отмена</button><button className="save-button" type="submit" disabled={isSaving}>{isSaving ? 'Сохраняем…' : 'Сохранить'}</button></div></form></section></div>;
}

function App() {
  const [assignments, setAssignments] = useState<Assignment[]>(sampleAssignments);
  const [editingAssignment, setEditingAssignment] = useState<Assignment>();
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [currentTime, setCurrentTime] = useState(() => Date.now());
  const [isReminderOpen, setIsReminderOpen] = useState(false);

  useEffect(() => { const timer = window.setInterval(() => setCurrentTime(Date.now()), 30000); return () => window.clearInterval(timer); }, []);

  useEffect(() => { const loadAssignments = async () => { const { data, error } = await supabase.from('assignments').select('id, subject, title, description, due_date, due_time, completed, created_at').order('due_date', { ascending: true }).order('due_time', { ascending: true }); if (error) { setLoadError('Не удалось загрузить сохранённые задания.'); return; } setAssignments([...sampleAssignments, ...(data as AssignmentRow[]).map(rowToAssignment)]); }; void loadAssignments(); }, []);

  const activeAssignments = assignments.filter((assignment) => !assignment.completed).map((assignment) => ({ ...assignment, timeLeft: getTimeLeft(assignment.dueDate, assignment.dueTime, currentTime) }));
  const completedAssignments = assignments.filter((assignment) => assignment.completed);
  const upcoming = useMemo(() => activeAssignments.slice().sort((first, second) => `${first.dueDate}T${first.dueTime}`.localeCompare(`${second.dueDate}T${second.dueTime}`)).slice(0, 3), [activeAssignments]);
  const reminders = useMemo(() => activeAssignments.map((assignment) => getReminder(assignment, new Date(currentTime))).filter((reminder): reminder is Reminder => Boolean(reminder)), [activeAssignments, currentTime]);
  const nearest = upcoming[0];
  const saveNewAssignment = async (values: FormValues) => { const { data, error } = await supabase.from('assignments').insert({ subject: values.subject.trim(), title: values.title.trim(), description: values.description.trim(), due_date: values.dueDate, due_time: values.dueTime }).select('id, subject, title, description, due_date, due_time, completed, created_at').maybeSingle(); if (error || !data) throw new Error('save failed'); setAssignments((current) => [...current, rowToAssignment(data as AssignmentRow, current.length)]); setIsAddModalOpen(false); };
  const saveEditedAssignment = async (values: FormValues) => { if (!editingAssignment) return; if (editingAssignment.id.startsWith('sample-')) { setAssignments((current) => current.map((item) => item.id === editingAssignment.id ? { ...item, ...values, subject: values.subject.trim(), title: values.title.trim(), description: values.description.trim(), dueDate: values.dueDate, dueTime: values.dueTime, date: formatDueDate(values.dueDate, values.dueTime), timeLeft: getTimeLeft(values.dueDate, values.dueTime), icon: values.subject.split(' ').map((word) => word[0]).join('').slice(0, 2).toUpperCase() || 'З' } : item)); setEditingAssignment(undefined); return; } const { data, error } = await supabase.from('assignments').update({ subject: values.subject.trim(), title: values.title.trim(), description: values.description.trim(), due_date: values.dueDate, due_time: values.dueTime }).eq('id', editingAssignment.id).select('id, subject, title, description, due_date, due_time, completed, created_at').maybeSingle(); if (error || !data) throw new Error('edit failed'); setAssignments((current) => current.map((item) => item.id === editingAssignment.id ? rowToAssignment(data as AssignmentRow, current.indexOf(item)) : item)); setEditingAssignment(undefined); };
  const toggleComplete = async (assignment: Assignment) => { const nextValue = !assignment.completed; if (assignment.id.startsWith('sample-')) { setAssignments((current) => current.map((item) => item.id === assignment.id ? { ...item, completed: nextValue, progress: nextValue ? 'Выполнено' : 'Не начато' } : item)); return; } const { error } = await supabase.from('assignments').update({ completed: nextValue }).eq('id', assignment.id); if (error) { setLoadError('Не удалось обновить статус задания.'); return; } setAssignments((current) => current.map((item) => item.id === assignment.id ? { ...item, completed: nextValue, progress: nextValue ? 'Выполнено' : 'Не начато' } : item)); };
  const deleteAssignment = async (assignment: Assignment) => { if (!window.confirm('Вы действительно хотите удалить это задание?')) return; if (assignment.id.startsWith('sample-')) { setAssignments((current) => current.filter((item) => item.id !== assignment.id)); return; } const { error } = await supabase.from('assignments').delete().eq('id', assignment.id); if (error) { setLoadError('Не удалось удалить задание.'); return; } setAssignments((current) => current.filter((item) => item.id !== assignment.id)); };

  return <div className="app-shell"><aside className="sidebar"><div className="brand"><div className="brand-mark"><Sparkles size={19} strokeWidth={2.5} /></div><span>Deadline<span>Mate</span></span></div><div className="workspace-switcher"><div className="workspace-avatar">К</div><div><b>КазГАСА</b><small>Учебный год 2024/25</small></div><ChevronDown size={15} /></div><nav className="main-nav" aria-label="Основная навигация"><p className="nav-caption">Рабочее пространство</p><a className="nav-link active" href="#overview"><LayoutDashboard size={18} />Обзор</a><a className="nav-link" href="#assignments"><ListTodo size={18} />Мои задания <em>{activeAssignments.length}</em></a><a className="nav-link" href="#calendar"><CalendarDays size={18} />Календарь</a><p className="nav-caption second">Личное</p><a className="nav-link" href="#completed"><CheckCircle2 size={18} />Выполненные <em>{completedAssignments.length}</em></a><a className="nav-link" href="#settings"><Settings2 size={18} />Настройки</a></nav><div className="sidebar-footer"><div className="focus-card"><Target size={18} /><div><b>Фокус недели</b><span>2 из 4 задач закрыто</span></div><div className="focus-ring">50%</div></div><div className="profile"><div className="profile-avatar">АК</div><div><b>Алина Ким</b><span>Студентка · 2 курс</span></div><MoreHorizontal size={18} /></div></div></aside><main className="main-content" id="overview"><header className="topbar"><div className="mobile-brand brand"><div className="brand-mark"><Sparkles size={17} /></div><span>Deadline<span>Mate</span></span></div><div className="breadcrumb"><span>Рабочее пространство</span><b>/</b><strong>Обзор</strong></div><div className="top-actions"><div className="notification-wrap"><button className={`icon-button notification ${isReminderOpen ? 'notification-active' : ''}`} aria-label="Уведомления" onClick={() => setIsReminderOpen((open) => !open)}><Bell size={19} />{reminders.length > 0 && <i />}</button>{isReminderOpen && <div className="reminder-popover"><div className="reminder-header"><div><b>Напоминания</b><span>{reminders.length ? 'Пора проверить ближайшие дедлайны' : 'Пока всё спокойно'}</span></div><span className="reminder-count">{reminders.length}</span></div>{reminders.length > 0 ? <div className="reminder-list">{reminders.map((reminder) => <div className="reminder-item" key={reminder.id}><div className="reminder-icon"><Clock3 size={15} /></div><div><b>{reminder.title}</b><span>{reminder.subject}</span><em>{reminder.text}</em></div></div>)}</div> : <div className="reminder-empty"><CheckCircle2 size={20} /><span>Нет активных напоминаний</span></div>}<small className="reminder-note">Напоминания показываются, пока сайт открыт.</small></div>}</div><div className="top-avatar">АК</div></div></header><div className="page-body"><section className="welcome-row"><div><div className="eyebrow"><span className="eyebrow-line" />СРЕДА, 27 НОЯБРЯ 2024</div><h1>Добрый день, Алина <span>✦</span></h1><p>Держи учебные дела под контролем. У тебя всё получится.</p></div><button className="add-button" onClick={() => setIsAddModalOpen(true)}><Plus size={19} />Добавить задание</button></section><section className="stats-grid" aria-label="Статистика"><StatCard icon={<ListTodo size={18} />} label="Всего заданий" value={String(activeAssignments.length)} note={`${completedAssignments.length} выполнено`} tone="lilac" /><StatCard icon={<Clock3 size={18} />} label="Ближайший дедлайн" value={nearest?.timeLeft || '—'} note={nearest ? `до ${nearest.date.split(',')[0]}` : 'пока нет заданий'} tone="peach" /><StatCard icon={<Check size={19} />} label="Выполнено" value={String(completedAssignments.length)} note="задания закрыты" tone="mint" /><div className="weekly-card"><div className="weekly-heading"><span>Продуктивность</span><b>Эта неделя</b></div><div className="week-bars"><i style={{ height: '42%' }} /><i style={{ height: '68%' }} /><i className="today" style={{ height: '93%' }} /><i style={{ height: '55%' }} /><i style={{ height: '30%' }} /><i style={{ height: '17%' }} /><i style={{ height: '12%' }} /></div><div className="week-labels"><span>Пн</span><span>Вт</span><span>Ср</span><span>Чт</span><span>Пт</span><span>Сб</span><span>Вс</span></div></div></section><div className="content-grid"><section className="assignments-section" id="assignments"><div className="section-heading"><div><h2>Мои задания</h2><p>Все учебные работы в одном месте</p></div><button className="filter-button">Все предметы <ChevronDown size={15} /></button></div>{loadError && <p className="load-error">{loadError}</p>}<div className="assignment-list">{activeAssignments.map((assignment) => <AssignmentCard key={assignment.id} assignment={assignment} onEdit={setEditingAssignment} onDelete={deleteAssignment} onToggleComplete={toggleComplete} />)}</div>{activeAssignments.length === 0 && <div className="empty-state">Все задания выполнены. Отличная работа.</div>}<button className="view-all">Показать все задания <ArrowUpRight size={16} /></button>{completedAssignments.length > 0 && <section className="completed-section" id="completed"><div className="section-heading"><div><h2>Выполненные</h2><p>Задания, которые уже закрыты</p></div><CheckCircle2 className="completed-heading-icon" size={20} /></div><div className="assignment-list">{completedAssignments.map((assignment) => <AssignmentCard key={assignment.id} assignment={assignment} onEdit={setEditingAssignment} onDelete={deleteAssignment} onToggleComplete={toggleComplete} />)}</div></section>}</section><aside className="deadlines-section"><div className="section-heading"><div><h2>Ближайшие дедлайны</h2><p>Не упусти важное</p></div><button className="round-arrow" aria-label="Открыть календарь"><ArrowUpRight size={16} /></button></div><div className="deadline-list">{upcoming.map((item, index) => <div className="deadline-item" key={item.id}><div className={`date-badge ${accentNames[index % accentNames.length]}`}><b>{item.dueDate.slice(8, 10)}</b><span>{monthNames[Number(item.dueDate.slice(5, 7)) - 1].slice(0, 3).toUpperCase()}</span></div><div className="deadline-copy"><b>{item.title}</b><span>{item.subject}</span></div></div>)}</div><div className="calendar-prompt"><div className="calendar-spark"><BookOpen size={18} /></div><div><b>Планируй наперёд</b><span>Добавь задания, чтобы видеть полную картину недели.</span></div></div></aside></div></div></main><div className="mobile-nav"><a className="selected"><LayoutDashboard size={19} /><span>Обзор</span></a><a><ListTodo size={19} /><span>Задания</span></a><a><CalendarDays size={19} /><span>Календарь</span></a><a><UserRound size={19} /><span>Профиль</span></a></div>{(isAddModalOpen || editingAssignment) && <AssignmentModal assignment={editingAssignment} onClose={() => { setIsAddModalOpen(false); setEditingAssignment(undefined); }} onSave={editingAssignment ? saveEditedAssignment : saveNewAssignment} />}</div>;
}

export default App;
