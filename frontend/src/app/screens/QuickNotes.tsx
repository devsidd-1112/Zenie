import React, { useState, useEffect } from 'react';
import { ZenieInput, ZenieTextarea } from '../components/zenie/ZenieInput';
import { ZenieButton } from '../components/zenie/ZenieButton';
import { ZenieChip } from '../components/zenie/ZenieChip';
import { ZenieCard } from '../components/zenie/ZenieCard';
import { Save, Trash2, Edit3 } from 'lucide-react';
import { useNotesStore } from '../../stores/useNotesStore';

export function QuickNotes() {
  const { notes, createNote, updateNote, deleteNote, searchNotes } = useNotesStore();
  
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const tags = [
    { id: 'important', label: '⭐ Important', color: 'pastel-yellow' as const },
    { id: 'study', label: '📚 Study', color: 'pastel-lavender' as const },
    { id: 'idea', label: '💡 Idea', color: 'pastel-mint' as const },
    { id: 'todo', label: '✅ To-Do', color: 'pastel-yellow' as const },
  ];

  // Filter notes based on search query
  const displayedNotes = searchQuery.trim() 
    ? searchNotes(searchQuery)
    : notes.slice().sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 10);

  // Calculate stats
  const totalNotes = notes.length;
  const thisWeekNotes = notes.filter(note => {
    const weekAgo = Date.now() - (7 * 24 * 60 * 60 * 1000);
    return note.createdAt > weekAgo;
  }).length;
  const taggedNotes = notes.filter(note => note.tags.length > 0).length;

  const toggleTag = (tagId: string) => {
    setSelectedTags(prev =>
      prev.includes(tagId)
        ? prev.filter(t => t !== tagId)
        : [...prev, tagId]
    );
  };

  const handleSaveNote = async () => {
    if (!title.trim() || !content.trim()) return;

    try {
      if (editingNoteId) {
        // Update existing note
        await updateNote(editingNoteId, {
          title: title.trim(),
          content: content.trim(),
          tags: selectedTags
        });
      } else {
        // Create new note
        await createNote({
          title: title.trim(),
          content: content.trim(),
          tags: selectedTags
        });
      }

      // Reset form
      setTitle('');
      setContent('');
      setSelectedTags([]);
      setEditingNoteId(null);
    } catch (error) {
      console.error('Save note error:', error);
    }
  };

  const handleEditNote = (noteId: string) => {
    const note = notes.find(n => n.id === noteId);
    if (note) {
      setTitle(note.title);
      setContent(note.content);
      setSelectedTags(note.tags);
      setEditingNoteId(noteId);
      // Scroll to top
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleDeleteNote = async (noteId: string) => {
    if (confirm('Are you sure you want to delete this note?')) {
      try {
        await deleteNote(noteId);
        // If we were editing this note, clear the form
        if (editingNoteId === noteId) {
          setTitle('');
          setContent('');
          setSelectedTags([]);
          setEditingNoteId(null);
        }
      } catch (error) {
        console.error('Delete note error:', error);
      }
    }
  };

  const handleClearForm = () => {
    setTitle('');
    setContent('');
    setSelectedTags([]);
    setEditingNoteId(null);
  };

  const formatDate = (timestamp: number) => {
    const now = Date.now();
    const diff = now - timestamp;
    const minutes = Math.floor(diff / (1000 * 60));
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));

    if (minutes < 60) return `${minutes} min ago`;
    if (hours < 24) return `${hours} hour${hours > 1 ? 's' : ''} ago`;
    if (days < 7) return `${days} day${days > 1 ? 's' : ''} ago`;
    return new Date(timestamp).toLocaleDateString();
  };

  const getColorForTags = (noteTags: string[]) => {
    if (noteTags.includes('study')) return 'pastel-lavender';
    if (noteTags.includes('idea')) return 'pastel-mint';
    return 'pastel-yellow';
  };

  return (
    <div className="min-h-screen bg-[#FDFDFD] pb-24">
      <div className="max-w-md mx-auto px-4 pt-8 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-gray-800">Quick Notes</h1>
            <p className="text-sm text-gray-500">
              {editingNoteId ? 'Editing note' : 'Capture your thoughts instantly'}
            </p>
          </div>
          <Edit3 size={24} className="text-gray-400" />
        </div>

        {/* Search Bar */}
        <ZenieInput
          placeholder="Search notes..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />

        {/* New Note Form */}
        <ZenieCard radius="xl">
          <div className="space-y-4">
            <ZenieInput
              placeholder="Note title..."
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            <ZenieTextarea
              placeholder="Write your note here..."
              value={content}
              onChange={(e) => setContent(e.target.value)}
              rows={6}
            />

            {/* Tag Selector */}
            <div className="space-y-2">
              <p className="text-sm text-gray-600">Tags</p>
              <div className="flex flex-wrap gap-2">
                {tags.map((tag) => (
                  <ZenieChip
                    key={tag.id}
                    variant={tag.color}
                    selected={selectedTags.includes(tag.id)}
                    onClick={() => toggleTag(tag.id)}
                  >
                    {tag.label}
                  </ZenieChip>
                ))}
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-2 pt-2">
              <ZenieButton 
                variant="filled" 
                color="purple" 
                className="flex-1 flex items-center justify-center gap-2"
                onClick={handleSaveNote}
                disabled={!title.trim() || !content.trim()}
              >
                <Save size={18} />
                {editingNoteId ? 'Update Note' : 'Save Note'}
              </ZenieButton>
              <button 
                className="px-4 py-3 rounded-[20px] bg-gray-100 hover:bg-gray-200 transition-all"
                onClick={handleClearForm}
              >
                <Trash2 size={18} className="text-gray-600" />
              </button>
            </div>
          </div>
        </ZenieCard>

        {/* Saved Notes */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-800">
              {searchQuery ? 'Search Results' : 'Recent Notes'}
            </h2>
            <span className="text-sm text-gray-600">
              {displayedNotes.length} note{displayedNotes.length !== 1 ? 's' : ''}
            </span>
          </div>
          <div className="space-y-3">
            {displayedNotes.length > 0 ? (
              displayedNotes.map((note) => {
                const color = getColorForTags(note.tags);
                const getGradientClass = (color: string) => {
                  if (color === 'pastel-lavender') return 'gradient-lavender';
                  if (color === 'pastel-mint') return 'gradient-mint';
                  return 'gradient-yellow';
                };

                return (
                  <ZenieCard 
                    key={note.id} 
                    variant={getGradientClass(color) as any}
                    radius="lg"
                    className="cursor-pointer hover:shadow-md transition-shadow"
                    onClick={() => handleEditNote(note.id)}
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between">
                        <h3 className="font-semibold text-gray-800">{note.title}</h3>
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-gray-500">{formatDate(note.updatedAt)}</span>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteNote(note.id);
                            }}
                            className="p-1 hover:bg-white/50 rounded-lg transition-colors"
                          >
                            <Trash2 size={14} className="text-gray-500" />
                          </button>
                        </div>
                      </div>
                      <p className="text-sm text-gray-600 line-clamp-2">{note.content}</p>
                      {note.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1 pt-2">
                          {note.tags.map((tagId) => {
                            const tag = tags.find(t => t.id === tagId);
                            return tag ? (
                              <span
                                key={tagId}
                                className="text-xs px-3 py-1 bg-white/60 rounded-full text-gray-700"
                              >
                                {tag.label}
                              </span>
                            ) : null;
                          })}
                        </div>
                      )}
                    </div>
                  </ZenieCard>
                );
              })
            ) : (
              <div className="text-center py-8 text-gray-500">
                <p>{searchQuery ? 'No notes found' : 'No notes yet'}</p>
                <p className="text-sm mt-1">
                  {searchQuery ? 'Try a different search' : 'Create your first note above'}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-3">
          <div className="bg-white rounded-[16px] p-3 shadow-sm text-center">
            <div className="text-2xl font-bold text-gray-800">{totalNotes}</div>
            <div className="text-xs text-gray-600 mt-1">Total Notes</div>
          </div>
          <div className="bg-white rounded-[16px] p-3 shadow-sm text-center">
            <div className="text-2xl font-bold text-purple-600">{thisWeekNotes}</div>
            <div className="text-xs text-gray-600 mt-1">This Week</div>
          </div>
          <div className="bg-white rounded-[16px] p-3 shadow-sm text-center">
            <div className="text-2xl font-bold text-emerald-600">{taggedNotes}</div>
            <div className="text-xs text-gray-600 mt-1">Tagged</div>
          </div>
        </div>
      </div>
    </div>
  );
}
