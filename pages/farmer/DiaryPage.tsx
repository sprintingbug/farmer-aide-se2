import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { DiaryEntry, ScheduledActivity } from '../../types';
import {
  getDiaryEntries, addDiaryEntry, deleteDiaryEntry, updateDiaryEntry,
  getScheduledActivities, addScheduledActivity, updateScheduledActivity, deleteScheduledActivity,
} from '../../services/mockService';
import { format, isToday, isBefore, startOfDay, parseISO } from 'date-fns';
import {
  Plus, BookOpen, Calendar, Save, X, Trash2, Pencil,
  CalendarClock, CheckCircle2, Clock, AlertCircle, ChevronDown, ChevronUp,
} from 'lucide-react';

// ─── Constants ───────────────────────────────────────────────────────────────

const ACTIVITY_CATEGORIES = [
  { label: 'Planting',    emoji: '🌱' },
  { label: 'Fertilizing', emoji: '🧪' },
  { label: 'Harvesting',  emoji: '🌾' },
  { label: 'Spraying',    emoji: '💧' },
  { label: 'Irrigation',  emoji: '🚿' },
  { label: 'Weeding',     emoji: '🌿' },
  { label: 'Monitoring',  emoji: '🔍' },
  { label: 'Other',       emoji: '📝' },
];

type Tab = 'diary' | 'schedule';
type Mode = 'list' | 'add' | 'edit';

const emptyDiaryForm = () => ({
  title: '',
  date: format(new Date(), 'yyyy-MM-dd'),
  notes: '',
  tags: [] as string[],
});

const emptyScheduleForm = () => ({
  title: '',
  scheduledDate: format(new Date(), 'yyyy-MM-dd'),
  notes: '',
  tags: [] as string[],
});

// ─── Sub-components (defined OUTSIDE DiaryPage to prevent remount on rerender)

const TagBadges: React.FC<{ tags: string[] }> = ({ tags }) => (
  <div className="flex flex-wrap gap-1.5 mt-2">
    {tags.map((tag, i) => {
      const cat = ACTIVITY_CATEGORIES.find(c => c.label === tag);
      return (
        <span key={i} className="text-[11px] bg-green-50 text-[#139E1C] px-2.5 py-1 rounded-full font-bold border border-green-100 flex items-center gap-1">
          {cat ? cat.emoji : '🏷'} {tag}
        </span>
      );
    })}
  </div>
);

interface FormPanelProps {
  isSchedule: boolean;
  mode: Mode;
  title: string;
  dateValue: string;
  notes: string;
  tags: string[];
  onTitleChange: (v: string) => void;
  onDateChange: (v: string) => void;
  onNotesChange: (v: string) => void;
  onTagToggle: (tag: string) => void;
  onSave: (e: React.FormEvent) => void;
  onCancel: () => void;
}

const FormPanel: React.FC<FormPanelProps> = ({
  isSchedule, mode, title, dateValue, notes, tags,
  onTitleChange, onDateChange, onNotesChange, onTagToggle, onSave, onCancel,
}) => (
  <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden animate-fade-in-up">
    <div className="px-5 py-4 flex justify-between items-center" style={{ background: 'linear-gradient(135deg, #0a5c0f 0%, #139E1C 100%)' }}>
      <h3 className="font-black text-white text-base">
        {mode === 'edit' ? `Edit ${isSchedule ? 'Schedule' : 'Entry'}` : `New ${isSchedule ? 'Scheduled Activity' : 'Entry'}`}
      </h3>
      <button type="button" onClick={onCancel} className="bg-white/20 p-1.5 rounded-full">
        <X size={16} className="text-white" />
      </button>
    </div>
    <form onSubmit={onSave} className="p-5 space-y-4">
      <div>
        <label className="block text-xs font-bold text-gray-500 mb-2 uppercase tracking-wide">Activity Type</label>
        <div className="flex flex-wrap gap-2">
          {ACTIVITY_CATEGORIES.map(cat => {
            const active = tags.includes(cat.label);
            return (
              <button
                key={cat.label}
                type="button"
                onClick={() => onTagToggle(cat.label)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border transition-all active:scale-95 ${
                  active ? 'bg-[#139E1C] text-white border-[#139E1C] shadow-sm' : 'bg-gray-50 text-gray-600 border-gray-200'
                }`}
              >
                <span>{cat.emoji}</span>{cat.label}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <label className="block text-xs font-bold text-gray-500 mb-1.5 uppercase tracking-wide">
          {isSchedule ? 'Scheduled Date' : 'Date'}
        </label>
        <div className="relative">
          <Calendar size={15} className="absolute left-3 top-3 text-gray-400" />
          <input
            type="date"
            required
            className="w-full pl-9 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#139E1C] focus:border-[#139E1C]"
            value={dateValue}
            onChange={e => onDateChange(e.target.value)}
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-bold text-gray-500 mb-1.5 uppercase tracking-wide">Activity Title</label>
        <input
          type="text"
          placeholder={isSchedule ? 'e.g., Apply 2nd dose fertilizer' : 'e.g., Applied Urea Fertilizer'}
          required
          className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#139E1C] focus:border-[#139E1C]"
          value={title}
          onChange={e => onTitleChange(e.target.value)}
        />
      </div>

      <div>
        <label className="block text-xs font-bold text-gray-500 mb-1.5 uppercase tracking-wide">Notes</label>
        <textarea
          rows={3}
          placeholder={isSchedule ? 'Any reminders or details...' : 'Details about the activity...'}
          className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#139E1C] focus:border-[#139E1C] resize-none"
          value={notes}
          onChange={e => onNotesChange(e.target.value)}
        />
      </div>

      <button
        type="submit"
        className="w-full py-3.5 bg-[#139E1C] text-white font-bold rounded-xl shadow-md flex items-center justify-center gap-2"
        style={{ boxShadow: '0 4px 16px rgba(19,158,28,0.35)' }}
      >
        <Save size={16} />
        {mode === 'edit' ? 'Save Changes' : isSchedule ? 'Add to Schedule' : 'Save Entry'}
      </button>
    </form>
  </div>
);

interface ScheduleCardProps {
  activity: ScheduledActivity;
  today: Date;
  onToggleComplete: (a: ScheduledActivity) => void;
  onEdit: (a: ScheduledActivity) => void;
  onDelete: (a: ScheduledActivity) => void;
}

const ScheduleCard: React.FC<ScheduleCardProps> = ({ activity: a, today, onToggleComplete, onEdit, onDelete }) => {
  const isOverdue = !a.completed && isBefore(startOfDay(parseISO(a.scheduledDate)), today);
  const isNow = isToday(parseISO(a.scheduledDate));
  return (
    <div className={`bg-white rounded-2xl shadow-sm overflow-hidden border-l-4 ${
      a.completed ? 'border-gray-300 opacity-60' : isOverdue ? 'border-red-400' : isNow ? 'border-amber-400' : 'border-[#139E1C]'
    }`}>
      <div className="p-4">
        <div className="flex justify-between items-start gap-2">
          <div className="flex-1 min-w-0">
            <p className={`font-black text-sm leading-tight ${a.completed ? 'line-through text-gray-400' : 'text-gray-900'}`}>
              {a.title}
            </p>
            <p className={`text-xs font-semibold flex items-center gap-1 mt-0.5 ${
              a.completed ? 'text-gray-400' : isOverdue ? 'text-red-500' : isNow ? 'text-amber-600' : 'text-gray-400'
            }`}>
              <Calendar size={11} />
              {format(parseISO(a.scheduledDate), 'MMMM d, yyyy')}
              {isOverdue && !a.completed && ' · Overdue'}
              {isNow && !a.completed && ' · Today'}
              {a.completed && a.completedAt && ` · Done ${format(parseISO(a.completedAt), 'MMM d')}`}
            </p>
            {a.notes && <p className="text-xs text-gray-500 mt-1 line-clamp-2">{a.notes}</p>}
            {a.tags.length > 0 && <TagBadges tags={a.tags} />}
          </div>
          <div className="flex flex-col gap-1.5 shrink-0">
            <button
              onClick={() => onToggleComplete(a)}
              className={`w-8 h-8 rounded-xl flex items-center justify-center active:scale-95 transition-transform ${a.completed ? 'bg-gray-100' : 'bg-green-50'}`}
            >
              <CheckCircle2 size={16} className={a.completed ? 'text-gray-400' : 'text-[#139E1C]'} />
            </button>
            {!a.completed && (
              <button
                onClick={() => onEdit(a)}
                className="w-8 h-8 rounded-xl bg-blue-50 flex items-center justify-center active:scale-95 transition-transform"
              >
                <Pencil size={13} className="text-blue-600" />
              </button>
            )}
            <button
              onClick={() => onDelete(a)}
              className="w-8 h-8 rounded-xl bg-red-50 flex items-center justify-center active:scale-95 transition-transform"
            >
              <Trash2 size={13} className="text-red-500" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

interface ScheduleGroupProps {
  label: string;
  icon: React.ReactNode;
  items: ScheduledActivity[];
  accent: string;
  emptyText: string;
  today: Date;
  onToggleComplete: (a: ScheduledActivity) => void;
  onEdit: (a: ScheduledActivity) => void;
  onDelete: (a: ScheduledActivity) => void;
}

const ScheduleGroup: React.FC<ScheduleGroupProps> = ({ label, icon, items, accent, emptyText, today, onToggleComplete, onEdit, onDelete }) => (
  <div>
    <div className="flex items-center gap-2 mb-2 px-1">
      {icon}
      <span className={`text-xs font-black uppercase tracking-wide ${accent}`}>{label}</span>
      <span className="text-xs text-gray-400 font-semibold">({items.length})</span>
    </div>
    {items.length === 0 ? (
      <p className="text-xs text-gray-400 px-1 mb-1">{emptyText}</p>
    ) : (
      <div className="space-y-2">
        {items.map(a => (
          <ScheduleCard key={a.id} activity={a} today={today} onToggleComplete={onToggleComplete} onEdit={onEdit} onDelete={onDelete} />
        ))}
      </div>
    )}
  </div>
);

// ─── Main Page ────────────────────────────────────────────────────────────────

export const DiaryPage: React.FC = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const uid = user?.id || '';

  const [tab, setTab] = useState<Tab>('diary');

  // Diary state
  const [entries, setEntries] = useState<DiaryEntry[]>(() => getDiaryEntries(uid));
  const [diaryMode, setDiaryMode] = useState<Mode>('list');
  const [diaryForm, setDiaryForm] = useState(emptyDiaryForm);
  const [diaryEditId, setDiaryEditId] = useState<string | null>(null);
  const [diaryDeleteTarget, setDiaryDeleteTarget] = useState<DiaryEntry | null>(null);

  // Schedule state
  const [activities, setActivities] = useState<ScheduledActivity[]>(() => getScheduledActivities(uid));
  const [schedMode, setSchedMode] = useState<Mode>('list');
  const [schedForm, setSchedForm] = useState(emptyScheduleForm);
  const [schedEditId, setSchedEditId] = useState<string | null>(null);
  const [schedDeleteTarget, setSchedDeleteTarget] = useState<ScheduledActivity | null>(null);
  const [showCompleted, setShowCompleted] = useState(false);

  const today = startOfDay(new Date());

  // ── Diary handlers ──
  const handleDiarySave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (diaryMode === 'edit' && diaryEditId) {
      updateDiaryEntry({ id: diaryEditId, userId: uid, date: new Date(diaryForm.date).toISOString(), title: diaryForm.title, notes: diaryForm.notes, tags: diaryForm.tags });
    } else {
      addDiaryEntry({ id: Date.now().toString(), userId: uid, date: new Date(diaryForm.date).toISOString(), title: diaryForm.title, notes: diaryForm.notes, tags: diaryForm.tags });
    }
    setEntries(getDiaryEntries(uid));
    setDiaryMode('list');
    setDiaryForm(emptyDiaryForm());
    setDiaryEditId(null);
    showToast(diaryMode === 'edit' ? 'Entry updated' : 'Entry saved');
  };

  const handleDiaryCancel = () => {
    setDiaryMode('list');
    setDiaryForm(emptyDiaryForm());
    setDiaryEditId(null);
  };

  const handleDiaryEdit = (entry: DiaryEntry) => {
    setDiaryForm({ title: entry.title, date: format(new Date(entry.date), 'yyyy-MM-dd'), notes: entry.notes, tags: entry.tags });
    setDiaryEditId(entry.id);
    setDiaryMode('edit');
  };

  const handleDiaryDelete = () => {
    if (!diaryDeleteTarget) return;
    deleteDiaryEntry(diaryDeleteTarget.id);
    setEntries(getDiaryEntries(uid));
    setDiaryDeleteTarget(null);
    showToast('Entry deleted', 'error');
  };

  // ── Schedule handlers ──
  const handleSchedSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (schedMode === 'edit' && schedEditId) {
      const existing = activities.find(a => a.id === schedEditId)!;
      updateScheduledActivity({ ...existing, scheduledDate: new Date(schedForm.scheduledDate).toISOString(), title: schedForm.title, notes: schedForm.notes, tags: schedForm.tags });
    } else {
      addScheduledActivity({ id: Date.now().toString(), userId: uid, scheduledDate: new Date(schedForm.scheduledDate).toISOString(), title: schedForm.title, notes: schedForm.notes, tags: schedForm.tags, completed: false });
    }
    setActivities(getScheduledActivities(uid));
    setSchedMode('list');
    setSchedForm(emptyScheduleForm());
    setSchedEditId(null);
    showToast(schedMode === 'edit' ? 'Activity updated' : 'Activity scheduled');
  };

  const handleSchedCancel = () => {
    setSchedMode('list');
    setSchedForm(emptyScheduleForm());
    setSchedEditId(null);
  };

  const handleSchedEdit = (a: ScheduledActivity) => {
    setSchedForm({ title: a.title, scheduledDate: format(new Date(a.scheduledDate), 'yyyy-MM-dd'), notes: a.notes || '', tags: a.tags });
    setSchedEditId(a.id);
    setSchedMode('edit');
  };

  const handleSchedDelete = () => {
    if (!schedDeleteTarget) return;
    deleteScheduledActivity(schedDeleteTarget.id);
    setActivities(getScheduledActivities(uid));
    setSchedDeleteTarget(null);
    showToast('Activity deleted', 'error');
  };

  const handleToggleComplete = (a: ScheduledActivity) => {
    updateScheduledActivity({ ...a, completed: !a.completed, completedAt: !a.completed ? new Date().toISOString() : undefined });
    setActivities(getScheduledActivities(uid));
  };

  const switchTab = (next: Tab) => {
    setTab(next);
    setDiaryMode('list'); setDiaryForm(emptyDiaryForm()); setDiaryEditId(null);
    setSchedMode('list'); setSchedForm(emptyScheduleForm()); setSchedEditId(null);
  };

  // Schedule grouping
  const pending = activities.filter(a => !a.completed);
  const completed = activities.filter(a => a.completed);
  const overdue = pending.filter(a => isBefore(startOfDay(parseISO(a.scheduledDate)), today));
  const todayItems = pending.filter(a => isToday(parseISO(a.scheduledDate)));
  const upcoming = pending.filter(a => !isBefore(startOfDay(parseISO(a.scheduledDate)), today) && !isToday(parseISO(a.scheduledDate)));

  const showingForm = (tab === 'diary' && (diaryMode === 'add' || diaryMode === 'edit'))
    || (tab === 'schedule' && (schedMode === 'add' || schedMode === 'edit'));

  return (
    <div className="min-h-screen bg-gray-50 pb-24">
      {/* Header */}
      <div className="sticky top-0 z-30 shadow-md" style={{ background: 'linear-gradient(135deg, #0a5c0f 0%, #139E1C 100%)' }}>
        <div className="flex items-center justify-between px-4 pt-4 pb-2">
          <div>
            <h1 className="font-black text-xl text-white flex items-center gap-2">
              <BookOpen size={20} /> Farm Diary
            </h1>
            <p className="text-green-100 text-xs font-medium mt-0.5">
              {tab === 'diary'
                ? `${entries.length} ${entries.length !== 1 ? 'entries' : 'entry'} recorded`
                : `${pending.length} pending · ${completed.length} done`}
            </p>
          </div>
          {!showingForm && (
            <button
              onClick={() => tab === 'diary' ? setDiaryMode('add') : setSchedMode('add')}
              className="flex items-center gap-1.5 bg-white text-[#139E1C] font-bold text-sm px-4 py-2 rounded-xl shadow-md active:scale-95 transition-transform"
            >
              <Plus size={16} /> Add
            </button>
          )}
        </div>

        <div className="flex px-4 pb-3 gap-2">
          <button
            onClick={() => switchTab('diary')}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold transition-all ${tab === 'diary' ? 'bg-white text-[#139E1C] shadow-md' : 'bg-white/20 text-white'}`}
          >
            <BookOpen size={13} /> Diary Log
          </button>
          <button
            onClick={() => switchTab('schedule')}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold transition-all ${tab === 'schedule' ? 'bg-white text-[#139E1C] shadow-md' : 'bg-white/20 text-white'}`}
          >
            <CalendarClock size={13} /> Schedule
            {overdue.length > 0 && (
              <span className="bg-red-500 text-white text-[9px] font-black w-4 h-4 rounded-full flex items-center justify-center">
                {overdue.length}
              </span>
            )}
          </button>
        </div>
      </div>

      <div className="px-4 mt-4 space-y-4">

        {/* ── DIARY TAB ── */}
        {tab === 'diary' && (
          <>
            {(diaryMode === 'add' || diaryMode === 'edit') && (
              <FormPanel
                isSchedule={false}
                mode={diaryMode}
                title={diaryForm.title}
                dateValue={diaryForm.date}
                notes={diaryForm.notes}
                tags={diaryForm.tags}
                onTitleChange={v => setDiaryForm(f => ({ ...f, title: v }))}
                onDateChange={v => setDiaryForm(f => ({ ...f, date: v }))}
                onNotesChange={v => setDiaryForm(f => ({ ...f, notes: v }))}
                onTagToggle={tag => setDiaryForm(f => ({ ...f, tags: f.tags.includes(tag) ? f.tags.filter(t => t !== tag) : [...f.tags, tag] }))}
                onSave={handleDiarySave}
                onCancel={handleDiaryCancel}
              />
            )}

            {diaryMode === 'list' && (
              entries.length === 0 ? (
                <div className="text-center py-24 flex flex-col items-center gap-4">
                  <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center">
                    <BookOpen size={36} className="text-[#139E1C]" />
                  </div>
                  <div>
                    <p className="font-bold text-gray-700 text-base">No diary entries yet</p>
                    <p className="text-gray-400 text-sm mt-1">Tap Add to record your first activity</p>
                  </div>
                  <button onClick={() => setDiaryMode('add')} className="mt-2 py-3 px-8 bg-[#139E1C] text-white font-bold rounded-2xl shadow-lg" style={{ boxShadow: '0 4px 16px rgba(19,158,28,0.4)' }}>
                    Add First Entry
                  </button>
                </div>
              ) : (
                entries.map(entry => (
                  <div key={entry.id} className="bg-white rounded-2xl shadow-sm border-l-4 border-[#139E1C] overflow-hidden">
                    <div className="p-4">
                      <div className="flex justify-between items-start gap-2">
                        <div className="flex-1 min-w-0">
                          <h4 className="font-black text-gray-900 text-base leading-tight">{entry.title}</h4>
                          <p className="text-xs text-gray-400 font-medium mt-1 flex items-center gap-1">
                            <Calendar size={11} />{format(new Date(entry.date), 'MMMM d, yyyy')}
                          </p>
                        </div>
                        <div className="flex gap-2 shrink-0">
                          <button onClick={() => handleDiaryEdit(entry)} className="w-8 h-8 rounded-xl bg-blue-50 flex items-center justify-center active:scale-95 transition-transform">
                            <Pencil size={14} className="text-blue-600" />
                          </button>
                          <button onClick={() => setDiaryDeleteTarget(entry)} className="w-8 h-8 rounded-xl bg-red-50 flex items-center justify-center active:scale-95 transition-transform">
                            <Trash2 size={14} className="text-red-500" />
                          </button>
                        </div>
                      </div>
                      {entry.notes && <p className="text-gray-600 text-sm mt-2 leading-relaxed line-clamp-3">{entry.notes}</p>}
                      {entry.tags.length > 0 && <TagBadges tags={entry.tags} />}
                    </div>
                  </div>
                ))
              )
            )}
          </>
        )}

        {/* ── SCHEDULE TAB ── */}
        {tab === 'schedule' && (
          <>
            {(schedMode === 'add' || schedMode === 'edit') && (
              <FormPanel
                isSchedule={true}
                mode={schedMode}
                title={schedForm.title}
                dateValue={schedForm.scheduledDate}
                notes={schedForm.notes}
                tags={schedForm.tags}
                onTitleChange={v => setSchedForm(f => ({ ...f, title: v }))}
                onDateChange={v => setSchedForm(f => ({ ...f, scheduledDate: v }))}
                onNotesChange={v => setSchedForm(f => ({ ...f, notes: v }))}
                onTagToggle={tag => setSchedForm(f => ({ ...f, tags: f.tags.includes(tag) ? f.tags.filter(t => t !== tag) : [...f.tags, tag] }))}
                onSave={handleSchedSave}
                onCancel={handleSchedCancel}
              />
            )}

            {schedMode === 'list' && (
              activities.length === 0 ? (
                <div className="text-center py-24 flex flex-col items-center gap-4">
                  <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center">
                    <CalendarClock size={36} className="text-[#139E1C]" />
                  </div>
                  <div>
                    <p className="font-bold text-gray-700 text-base">No scheduled activities</p>
                    <p className="text-gray-400 text-sm mt-1">Plan your next farm activity in advance</p>
                  </div>
                  <button onClick={() => setSchedMode('add')} className="mt-2 py-3 px-8 bg-[#139E1C] text-white font-bold rounded-2xl shadow-lg" style={{ boxShadow: '0 4px 16px rgba(19,158,28,0.4)' }}>
                    Schedule First Activity
                  </button>
                </div>
              ) : (
                <div className="space-y-5">
                  {overdue.length > 0 && (
                    <ScheduleGroup
                      label="Overdue" accent="text-red-500" emptyText="" today={today}
                      icon={<AlertCircle size={14} className="text-red-500" />}
                      items={overdue.sort((a, b) => a.scheduledDate.localeCompare(b.scheduledDate))}
                      onToggleComplete={handleToggleComplete} onEdit={handleSchedEdit} onDelete={setSchedDeleteTarget}
                    />
                  )}
                  <ScheduleGroup
                    label="Today" accent="text-amber-600" emptyText="Nothing scheduled for today." today={today}
                    icon={<Clock size={14} className="text-amber-500" />}
                    items={todayItems}
                    onToggleComplete={handleToggleComplete} onEdit={handleSchedEdit} onDelete={setSchedDeleteTarget}
                  />
                  <ScheduleGroup
                    label="Upcoming" accent="text-[#139E1C]" emptyText="No upcoming activities scheduled." today={today}
                    icon={<CalendarClock size={14} className="text-[#139E1C]" />}
                    items={upcoming.sort((a, b) => a.scheduledDate.localeCompare(b.scheduledDate))}
                    onToggleComplete={handleToggleComplete} onEdit={handleSchedEdit} onDelete={setSchedDeleteTarget}
                  />
                  {completed.length > 0 && (
                    <div>
                      <button onClick={() => setShowCompleted(v => !v)} className="w-full flex items-center justify-between px-1 mb-2">
                        <div className="flex items-center gap-2">
                          <CheckCircle2 size={14} className="text-gray-400" />
                          <span className="text-xs font-black uppercase tracking-wide text-gray-400">Completed</span>
                          <span className="text-xs text-gray-400 font-semibold">({completed.length})</span>
                        </div>
                        {showCompleted ? <ChevronUp size={14} className="text-gray-400" /> : <ChevronDown size={14} className="text-gray-400" />}
                      </button>
                      {showCompleted && (
                        <div className="space-y-2">
                          {completed
                            .sort((a, b) => (b.completedAt || '').localeCompare(a.completedAt || ''))
                            .map(a => (
                              <ScheduleCard key={a.id} activity={a} today={today} onToggleComplete={handleToggleComplete} onEdit={handleSchedEdit} onDelete={setSchedDeleteTarget} />
                            ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )
            )}
          </>
        )}
      </div>

      {/* Diary delete modal */}
      {diaryDeleteTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end justify-center sm:items-center" onClick={() => setDiaryDeleteTarget(null)}>
          <div className="bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl w-full max-w-sm p-6" onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-start mb-3">
              <div>
                <h3 className="font-black text-gray-900 text-lg">Delete Entry?</h3>
                <p className="text-sm text-gray-500 mt-1">"{diaryDeleteTarget.title}" will be permanently removed.</p>
              </div>
              <button onClick={() => setDiaryDeleteTarget(null)} className="bg-gray-100 p-1.5 rounded-full"><X size={16} className="text-gray-500" /></button>
            </div>
            <div className="flex gap-3 mt-4">
              <button onClick={() => setDiaryDeleteTarget(null)} className="flex-1 py-3 border-2 border-gray-200 text-gray-600 font-bold rounded-xl text-sm">Cancel</button>
              <button onClick={handleDiaryDelete} className="flex-1 py-3 bg-red-500 text-white font-bold rounded-xl text-sm">Delete</button>
            </div>
          </div>
        </div>
      )}

      {/* Schedule delete modal */}
      {schedDeleteTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end justify-center sm:items-center" onClick={() => setSchedDeleteTarget(null)}>
          <div className="bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl w-full max-w-sm p-6" onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-start mb-3">
              <div>
                <h3 className="font-black text-gray-900 text-lg">Remove Schedule?</h3>
                <p className="text-sm text-gray-500 mt-1">"{schedDeleteTarget.title}" will be permanently removed.</p>
              </div>
              <button onClick={() => setSchedDeleteTarget(null)} className="bg-gray-100 p-1.5 rounded-full"><X size={16} className="text-gray-500" /></button>
            </div>
            <div className="flex gap-3 mt-4">
              <button onClick={() => setSchedDeleteTarget(null)} className="flex-1 py-3 border-2 border-gray-200 text-gray-600 font-bold rounded-xl text-sm">Cancel</button>
              <button onClick={handleSchedDelete} className="flex-1 py-3 bg-red-500 text-white font-bold rounded-xl text-sm">Remove</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
