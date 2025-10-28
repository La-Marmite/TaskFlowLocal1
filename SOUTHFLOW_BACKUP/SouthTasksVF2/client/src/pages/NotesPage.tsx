import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Trash2, ChevronDown } from "lucide-react";
import { queryClient } from "@/lib/queryClient";
import { getNotes, createNote, deleteNote, getNoteChats } from "@/lib/api";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useNotification } from "@/hooks/use-notification";
import type { Note, InsertNote } from "@shared/schema";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export default function NotesPage() {
  const { notify } = useNotification();
  const [selectedChatId, setSelectedChatId] = useState<string | null>(null);
  const [noteToDelete, setNoteToDelete] = useState<Note | null>(null);
  const [newLifeContent, setNewLifeContent] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const previousNotesLengthRef = useRef<number>(0);

  const { data: noteChats = [] } = useQuery({
    queryKey: ['/api/note-chats'],
    queryFn: getNoteChats,
  });

  useEffect(() => {
    if (noteChats.length === 0) return;
    
    const savedChatId = localStorage.getItem('lastSelectedNoteChat');
    const chatExists = savedChatId && noteChats.some((chat: any) => chat.id === savedChatId);
    
    if (chatExists) {
      setSelectedChatId(savedChatId);
    } else {
      setSelectedChatId(noteChats[0].id);
      localStorage.setItem('lastSelectedNoteChat', noteChats[0].id);
    }
  }, [noteChats]);
  
  useEffect(() => {
    if (noteChats.length > 0 && !selectedChatId) {
      setSelectedChatId(noteChats[0].id);
      localStorage.setItem('lastSelectedNoteChat', noteChats[0].id);
    }
  }, [noteChats, selectedChatId]);

  useEffect(() => {
    if (selectedChatId) {
      localStorage.setItem('lastSelectedNoteChat', selectedChatId);
    }
  }, [selectedChatId]);

  const { data: allNotes = [] } = useQuery({
    queryKey: ['/api/notes'],
    queryFn: () => getNotes(),
  });

  const currentChat = selectedChatId ? noteChats.find(chat => chat.id === selectedChatId) : noteChats[0];
  const notes = selectedChatId 
    ? allNotes.filter(note => note.chatId === selectedChatId || (note.chatId === null && note.type === currentChat?.type))
    : allNotes.filter(note => note.chatId === noteChats[0]?.id || (note.chatId === null && note.type === noteChats[0]?.type));

  useEffect(() => {
    previousNotesLengthRef.current = notes.length;
  }, [selectedChatId]);

  useEffect(() => {
    if (notes.length > previousNotesLengthRef.current && messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
    previousNotesLengthRef.current = notes.length;
  }, [notes]);

  const createMutation = useMutation({
    mutationFn: createNote,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/notes'] });
      notify({ title: "✓ Note créée" });
    },
    onError: () => {
      notify({ title: "✗ Erreur lors de la création", variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteNote,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/notes'] });
      notify({ title: "✓ Note supprimée" });
      setNoteToDelete(null);
    },
    onError: () => {
      notify({ title: "✗ Erreur lors de la suppression", variant: "destructive" });
    },
  });

  const handleCreateLifeEntry = () => {
    if (!newLifeContent.trim()) {
      notify({ title: "✗ L'entrée ne peut pas être vide", variant: "destructive" });
      return;
    }

    if (!currentChat) {
      notify({ title: "✗ Aucun chat sélectionné", description: "Veuillez sélectionner ou créer un chat", variant: "destructive" });
      return;
    }

    const lines = newLifeContent.split('\n');
    const title = lines[0];
    const content = newLifeContent;

    createMutation.mutate({ 
      title, 
      content,
      type: currentChat.type || 'life',
      chatId: currentChat.id
    });
    setNewLifeContent("");
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleCreateLifeEntry();
    }
  };


  const handleDelete = (note: Note) => {
    setNoteToDelete(note);
  };

  const formatTimestamp = (date: Date) => {
    const now = new Date();
    const noteDate = new Date(date);
    const diffMs = now.getTime() - noteDate.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return "À l'instant";
    if (diffMins < 60) return `Il y a ${diffMins} min`;
    if (diffHours < 24) return `Il y a ${diffHours}h`;
    if (diffDays < 7) return `Il y a ${diffDays}j`;
    
    return noteDate.toLocaleDateString('fr-FR', { 
      day: 'numeric', 
      month: 'short',
      year: noteDate.getFullYear() !== now.getFullYear() ? 'numeric' : undefined
    });
  };

  const formatTime = (date: Date) => {
    return new Date(date).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  };

  const formatDateSeparator = (date: Date) => {
    const noteDate = new Date(date);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (noteDate.toDateString() === today.toDateString()) {
      return "Aujourd'hui";
    } else if (noteDate.toDateString() === yesterday.toDateString()) {
      return "Hier";
    } else {
      return noteDate.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    }
  };

  const groupNotesByDate = (notes: Note[]) => {
    const groups: { date: string; notes: Note[] }[] = [];
    let currentDate = '';

    notes.forEach((note) => {
      const noteDate = new Date(note.createdAt).toDateString();
      if (noteDate !== currentDate) {
        currentDate = noteDate;
        groups.push({ date: noteDate, notes: [note] });
      } else {
        groups[groups.length - 1].notes.push(note);
      }
    });

    return groups;
  };

  const sortedNotes = [...notes].sort((a, b) => {
    const timeA = a.createdAt instanceof Date ? a.createdAt.getTime() : new Date(a.createdAt).getTime();
    const timeB = b.createdAt instanceof Date ? b.createdAt.getTime() : new Date(b.createdAt).getTime();
    return timeA - timeB;
  });

  if (noteChats.length === 0) {
    return (
      <div className="p-3 sm:p-6 max-w-4xl mx-auto h-full flex flex-col items-center justify-center">
        <div className="text-center space-y-4">
          <div className="text-6xl mb-4">📝</div>
          <h2 className="text-2xl font-bold">Aucun chat disponible</h2>
          <p className="text-muted-foreground">
            Créez votre premier chat pour commencer à écrire des notes
          </p>
          <Button 
            onClick={() => window.location.href = '/settings'}
            className="mt-4"
          >
            Aller aux paramètres
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-3 sm:p-6 max-w-4xl mx-auto h-full flex flex-col">
      <div className="flex items-center justify-between mb-4 sm:mb-6">
        <h1 className="text-2xl sm:text-3xl font-bold">Notes</h1>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" className="gap-2">
              {currentChat ? (
                <>
                  {currentChat.imageUrl ? (
                    <div className="w-6 h-6 rounded-md overflow-hidden">
                      <img 
                        src={currentChat.imageUrl} 
                        alt={currentChat.name} 
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ) : currentChat.emoji ? (
                    <span className="text-base">{currentChat.emoji}</span>
                  ) : null}
                  <span>{currentChat.name}</span>
                </>
              ) : (
                <span>Sélectionner un chat</span>
              )}
              <ChevronDown className="w-4 h-4 opacity-50" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {noteChats.map((chat: any) => (
              <DropdownMenuItem
                key={chat.id}
                onClick={() => setSelectedChatId(chat.id)}
                className="gap-2"
              >
                <div
                  className="w-6 h-6 rounded-md flex items-center justify-center overflow-hidden"
                  style={{ backgroundColor: chat.imageUrl ? 'transparent' : chat.color }}
                >
                  {chat.imageUrl ? (
                    <img 
                      src={chat.imageUrl} 
                      alt={chat.name} 
                      className="w-full h-full object-cover"
                    />
                  ) : chat.emoji ? (
                    chat.emoji
                  ) : null}
                </div>
                <span>{chat.name}</span>
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <Card className="flex-1 flex flex-col overflow-hidden max-h-[calc(100vh-12rem)]">
        <ScrollArea className="flex-1 p-4">
          <div className="space-y-3">
            {sortedNotes.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <p className="text-muted-foreground text-sm">
                  Aucune entrée pour le moment.
                </p>
                <p className="text-muted-foreground text-xs mt-2">
                  Commencez à écrire ci-dessous pour créer votre première entrée.
                </p>
              </div>
            ) : (
              <>
                {groupNotesByDate(sortedNotes).map((group) => (
                  <div key={group.date}>
                    <div className="flex items-center gap-3 my-4">
                      <div className="h-px bg-border flex-1"></div>
                      <span className="text-xs text-muted-foreground font-medium uppercase tracking-wide">
                        {formatDateSeparator(new Date(group.notes[0].createdAt))}
                      </span>
                      <div className="h-px bg-border flex-1"></div>
                    </div>
                    {group.notes.map((note) => (
                      <div
                        key={note.id}
                        className="group flex gap-3 p-3 sm:p-4 bg-card border rounded-lg hover-elevate transition-all mb-3"
                        data-testid={`note-${note.id}`}
                      >
                        <div className="flex-1 min-w-0">
                          {(note.content.includes('\n') || note.content.length > 60) ? (
                            <>
                              <div className="flex items-start justify-between gap-2 mb-2">
                                <h3 className="font-semibold text-sm sm:text-base line-clamp-1 break-words">
                                  {note.title}
                                </h3>
                                <span className="text-xs text-muted-foreground whitespace-nowrap flex-shrink-0">
                                  {formatTime(note.createdAt)}
                                </span>
                              </div>
                              <p className="text-sm text-muted-foreground whitespace-pre-wrap break-words">
                                {note.content}
                              </p>
                            </>
                          ) : (
                            <div className="flex items-start justify-between gap-2">
                              <p className="text-sm font-semibold whitespace-pre-wrap break-words flex-1">
                                {note.content}
                              </p>
                              <span className="text-xs text-muted-foreground whitespace-nowrap flex-shrink-0">
                                {formatTime(note.createdAt)}
                              </span>
                            </div>
                          )}
                        </div>
                        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDelete(note)}
                            className="h-8 w-8 p-0 hover:text-destructive"
                            title="Supprimer"
                            data-testid={`button-delete-${note.id}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                ))}
              </>
            )}
            <div ref={messagesEndRef} />
          </div>
        </ScrollArea>

        <div className="border-t p-4 flex-shrink-0">
          <Input
            value={newLifeContent}
            onChange={(e) => setNewLifeContent(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Écrire une nouvelle entrée..."
            className="w-full"
            data-testid="input-new-note"
          />
          <p className="text-xs text-muted-foreground mt-2">
            Appuyez sur Entrée pour envoyer
          </p>
        </div>
      </Card>

      <AlertDialog open={!!noteToDelete} onOpenChange={(open) => !open && setNoteToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer cette note ?</AlertDialogTitle>
            <AlertDialogDescription>
              Cette action est irréversible. La note "{noteToDelete?.title}" sera définitivement supprimée.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => noteToDelete && deleteMutation.mutate(noteToDelete.id)}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Supprimer
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
