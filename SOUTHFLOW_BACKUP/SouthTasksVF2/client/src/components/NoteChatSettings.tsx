import { useState, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { getNoteChats, createNoteChat, updateNoteChat, deleteNoteChat, uploadNoteChatImage } from "@/lib/api";
import { queryClient } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Plus, Trash2, Edit, X, MoreVertical, Upload } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useNotification } from "@/hooks/use-notification";

export function NoteChatSettings() {
  const { notify } = useNotification();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const editFileInputRef = useRef<HTMLInputElement>(null);
  
  const [newChat, setNewChat] = useState({ name: "", imageUrl: null as string | null, color: "#8b5cf6" });
  const [editingChat, setEditingChat] = useState<any>(null);
  const [uploading, setUploading] = useState(false);
  const [editUploading, setEditUploading] = useState(false);

  const { data: chats = [] } = useQuery({
    queryKey: ["/api/note-chats"],
    queryFn: getNoteChats,
  });

  const sortedChats = [...chats].sort((a: any, b: any) => a.displayOrder - b.displayOrder);

  const createMutation = useMutation({
    mutationFn: createNoteChat,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/note-chats"] });
      queryClient.invalidateQueries({ queryKey: ["/api/notes"] });
      setNewChat({ name: "", imageUrl: null, color: "#8b5cf6" });
      if (fileInputRef.current) fileInputRef.current.value = "";
      notify({ title: "✓ Chat créé!" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => updateNoteChat(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/note-chats"] });
      queryClient.invalidateQueries({ queryKey: ["/api/notes"] });
      setEditingChat(null);
      if (editFileInputRef.current) editFileInputRef.current.value = "";
      notify({ title: "✓ Chat mis à jour!" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteNoteChat,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/note-chats"] });
      queryClient.invalidateQueries({ queryKey: ["/api/notes"] });
      notify({ title: "✓ Chat supprimé!" });
    },
  });

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      notify({
        title: "⚠ Fichier trop volumineux",
        description: "L'image doit faire moins de 5MB",
        variant: "destructive",
      });
      return;
    }

    setUploading(true);
    try {
      const { imageUrl } = await uploadNoteChatImage(file);
      setNewChat(prev => ({ ...prev, imageUrl }));
      notify({ title: "✓ Image uploadée!" });
    } catch (error) {
      notify({
        title: "⚠ Erreur d'upload",
        variant: "destructive",
      });
    } finally {
      setUploading(false);
    }
  };

  const handleEditFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      notify({
        title: "⚠ Fichier trop volumineux",
        description: "L'image doit faire moins de 5MB",
        variant: "destructive",
      });
      return;
    }

    setEditUploading(true);
    try {
      const { imageUrl } = await uploadNoteChatImage(file);
      setEditingChat((prev: any) => ({ ...prev, imageUrl }));
      notify({ title: "✓ Image uploadée!" });
    } catch (error) {
      notify({
        title: "⚠ Erreur d'upload",
        variant: "destructive",
      });
    } finally {
      setEditUploading(false);
    }
  };

  const handleCreate = () => {
    if (!newChat.name.trim()) {
      notify({ title: "⚠ Nom requis", variant: "destructive" });
      return;
    }
    if (!newChat.imageUrl) {
      notify({ title: "⚠ Image requise", variant: "destructive" });
      return;
    }
    createMutation.mutate({
      ...newChat,
      displayOrder: chats.length,
    });
  };

  const handleUpdate = () => {
    if (!editingChat?.name.trim()) {
      notify({ title: "⚠ Nom requis", variant: "destructive" });
      return;
    }
    updateMutation.mutate({
      id: editingChat.id,
      data: {
        name: editingChat.name,
        imageUrl: editingChat.imageUrl,
        color: editingChat.color,
      },
    });
  };

  const handleDelete = (id: string) => {
    if (chats.length <= 1) {
      notify({ title: "⚠ Il faut au moins 1 chat", variant: "destructive" });
      return;
    }
    if (confirm("Supprimer ce chat? Les notes associées resteront mais sans chat assigné.")) {
      deleteMutation.mutate(id);
    }
  };

  return (
    <Card className="border-border/50">
      <CardHeader>
        <CardTitle className="text-lg font-semibold flex items-center gap-2">
          💬 Gestion des Chats de Notes
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid gap-4">
          <div className="grid gap-2">
            <Label>Nom du Chat</Label>
            <Input
              value={editingChat ? editingChat.name : newChat.name}
              onChange={(e) => editingChat ? setEditingChat({ ...editingChat, name: e.target.value }) : setNewChat({ ...newChat, name: e.target.value })}
              placeholder="Ex: Notes Perso"
            />
          </div>

          <div className="grid gap-2">
            <Label>Image / Logo du Chat</Label>
            <div className="flex items-center gap-3">
              {(editingChat ? editingChat.imageUrl : newChat.imageUrl) ? (
                <div className="w-16 h-16 rounded-lg border-2 border-border overflow-hidden">
                  <img 
                    src={editingChat ? editingChat.imageUrl : newChat.imageUrl} 
                    alt="Chat logo" 
                    className="w-full h-full object-cover"
                  />
                </div>
              ) : (
                <div className="w-16 h-16 rounded-lg border-2 border-dashed border-border flex items-center justify-center text-muted-foreground">
                  <Upload className="w-6 h-6" />
                </div>
              )}
              <div className="flex-1">
                <input
                  ref={editingChat ? editFileInputRef : fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={editingChat ? handleEditFileUpload : handleFileUpload}
                  className="hidden"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => editingChat ? editFileInputRef.current?.click() : fileInputRef.current?.click()}
                  disabled={uploading || editUploading}
                  className="w-full"
                >
                  <Upload className="w-4 h-4 mr-2" />
                  {uploading || editUploading ? "Upload en cours..." : "Uploader une image"}
                </Button>
              </div>
            </div>
          </div>

          <div className="grid gap-2">
            <Label>Couleur</Label>
            <Input
              type="color"
              value={editingChat ? editingChat.color : newChat.color}
              onChange={(e) => editingChat ? setEditingChat({ ...editingChat, color: e.target.value }) : setNewChat({ ...newChat, color: e.target.value })}
            />
          </div>

          <div className="flex gap-2">
            {editingChat ? (
              <>
                <Button onClick={handleUpdate} className="flex-1">
                  Mettre à jour
                </Button>
                <Button onClick={() => setEditingChat(null)} variant="outline">
                  <X className="w-4 h-4" />
                </Button>
              </>
            ) : (
              <Button onClick={handleCreate} className="flex-1">
                <Plus className="w-4 h-4 mr-2" />
                Créer Chat
              </Button>
            )}
          </div>
        </div>

        <div className="space-y-2">
          <Label>Chats existants ({sortedChats.length})</Label>
          <div className="space-y-2">
            {sortedChats.map((chat: any) => (
              <div
                key={chat.id}
                className="flex items-center justify-between p-3 bg-muted/30 rounded-md border border-border/30"
              >
                <div className="flex items-center gap-3">
                  <div
                    className="w-10 h-10 rounded-lg border-2 overflow-hidden flex items-center justify-center"
                    style={{ borderColor: chat.color }}
                  >
                    {chat.imageUrl ? (
                      <img 
                        src={chat.imageUrl} 
                        alt={chat.name} 
                        className="w-full h-full object-cover"
                      />
                    ) : chat.emoji ? (
                      <span className="text-xl">{chat.emoji}</span>
                    ) : (
                      <Upload className="w-5 h-5 text-muted-foreground" />
                    )}
                  </div>
                  <div>
                    <div className="font-medium">{chat.name}</div>
                  </div>
                </div>

                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="sm">
                      <MoreVertical className="w-4 h-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={() => setEditingChat(chat)}>
                      <Edit className="w-4 h-4 mr-2" />
                      Modifier
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => handleDelete(chat.id)}
                      className="text-destructive"
                    >
                      <Trash2 className="w-4 h-4 mr-2" />
                      Supprimer
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
