import type {
  Category,
  Subcategory,
  Task,
  SavedTask,
  SavedTaskSubtask,
  CalendarEvent,
  Reward,
  WalletTransaction,
  WheelItem,
  WheelSpin,
  ActiveReward,
  EvolutionStage,
  NoteChat,
  Note,
  Debt,
  DebtPayment,
  MedicationType,
  DoseOption,
  Medication,
  SleepSession,
  Subtask,
  SubtaskNote,
  AppSection,
} from "@shared/schema";

async function fetchApi<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...options,
    credentials: "include",
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`${res.status}: ${text}`);
  }

  return res.json();
}

export async function getCategories(): Promise<Category[]> {
  return fetchApi("/api/categories");
}

export async function createCategory(data: Partial<Category>): Promise<Category> {
  return fetchApi("/api/categories", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
}

export async function updateCategory(id: string, data: Partial<Category>): Promise<Category> {
  return fetchApi(`/api/categories/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
}

export async function deleteCategory(id: string): Promise<void> {
  return fetchApi(`/api/categories/${id}`, { method: "DELETE" });
}

export async function uploadCategoryImage(file: File): Promise<{ imageUrl: string }> {
  const formData = new FormData();
  formData.append("image", file);
  return fetchApi("/api/categories/upload-image", {
    method: "POST",
    body: formData,
  });
}

export async function getSubcategories(categoryId?: string): Promise<Subcategory[]> {
  const url = categoryId ? `/api/subcategories?categoryId=${categoryId}` : "/api/subcategories";
  return fetchApi(url);
}

export async function createSubcategory(data: Partial<Subcategory>): Promise<Subcategory> {
  return fetchApi("/api/subcategories", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
}

export async function updateSubcategory(id: string, data: Partial<Subcategory>): Promise<Subcategory> {
  return fetchApi(`/api/subcategories/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
}

export async function deleteSubcategory(id: string): Promise<void> {
  return fetchApi(`/api/subcategories/${id}`, { method: "DELETE" });
}

export async function uploadSubcategoryImage(file: File): Promise<{ imageUrl: string }> {
  const formData = new FormData();
  formData.append("image", file);
  return fetchApi("/api/subcategories/upload-image", {
    method: "POST",
    body: formData,
  });
}

export async function getTasks(): Promise<Task[]> {
  return fetchApi("/api/tasks");
}

export async function createTask(data: Partial<Task>): Promise<Task> {
  return fetchApi("/api/tasks", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
}

export async function updateTask(id: string, data: Partial<Task>): Promise<Task> {
  return fetchApi(`/api/tasks/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
}

export async function deleteTask(id: string): Promise<void> {
  return fetchApi(`/api/tasks/${id}`, { method: "DELETE" });
}

export async function validateTask(id: string): Promise<any> {
  return fetchApi(`/api/tasks/${id}/validate`, { method: "POST" });
}

export async function restoreTask(id: string): Promise<Task> {
  return fetchApi(`/api/tasks/${id}/restore`, { method: "POST" });
}

export async function controlTaskTimer(id: string, action: 'start' | 'pause' | 'reset'): Promise<Task> {
  return fetchApi(`/api/tasks/${id}/timer`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action }),
  });
}

export async function getSubtasks(taskId?: string, calendarEventId?: string): Promise<Subtask[]> {
  const params = new URLSearchParams();
  if (taskId) params.append("taskId", taskId);
  if (calendarEventId) params.append("calendarEventId", calendarEventId);
  const url = `/api/subtasks${params.toString() ? `?${params.toString()}` : ''}`;
  return fetchApi(url);
}

export async function createSubtask(data: Partial<Subtask>): Promise<Subtask> {
  return fetchApi("/api/subtasks", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
}

export async function updateSubtask(id: string, data: Partial<Subtask>): Promise<Subtask> {
  return fetchApi(`/api/subtasks/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
}

export async function deleteSubtask(id: string): Promise<void> {
  return fetchApi(`/api/subtasks/${id}`, { method: "DELETE" });
}

export async function validateSubtask(id: string): Promise<any> {
  return fetchApi(`/api/subtasks/${id}/validate`, { method: "POST" });
}

export async function controlSubtaskTimer(id: string, action: 'start' | 'pause' | 'reset'): Promise<Subtask> {
  return fetchApi(`/api/subtasks/${id}/timer`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action }),
  });
}

export async function getSubtaskNotes(subtaskId: string): Promise<SubtaskNote[]> {
  return fetchApi(`/api/subtasks/${subtaskId}/notes`);
}

export async function createSubtaskNote(subtaskId: string, data: Partial<SubtaskNote>): Promise<SubtaskNote> {
  return fetchApi(`/api/subtasks/${subtaskId}/notes`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
}

export async function updateSubtaskNote(id: string, data: Partial<SubtaskNote>): Promise<SubtaskNote> {
  return fetchApi(`/api/subtasks/notes/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
}

export async function deleteSubtaskNote(id: string): Promise<void> {
  return fetchApi(`/api/subtasks/notes/${id}`, { method: "DELETE" });
}

export async function getSavedTasks(): Promise<SavedTask[]> {
  return fetchApi("/api/saved-tasks");
}

export async function createSavedTask(data: Partial<SavedTask>): Promise<SavedTask> {
  return fetchApi("/api/saved-tasks", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
}

export async function updateSavedTask(id: string, data: Partial<SavedTask>): Promise<SavedTask> {
  return fetchApi(`/api/saved-tasks/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
}

export async function deleteSavedTask(id: string): Promise<void> {
  return fetchApi(`/api/saved-tasks/${id}`, { method: "DELETE" });
}

export async function getSavedTaskSubtasks(savedTaskId?: string): Promise<SavedTaskSubtask[]> {
  const url = savedTaskId ? `/api/saved-task-subtasks?savedTaskId=${savedTaskId}` : "/api/saved-task-subtasks";
  return fetchApi(url);
}

export async function createSavedTaskSubtask(data: Partial<SavedTaskSubtask>): Promise<SavedTaskSubtask> {
  return fetchApi("/api/saved-task-subtasks", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
}

export async function updateSavedTaskSubtask(id: string, data: Partial<SavedTaskSubtask>): Promise<SavedTaskSubtask> {
  return fetchApi(`/api/saved-task-subtasks/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
}

export async function deleteSavedTaskSubtask(id: string): Promise<void> {
  return fetchApi(`/api/saved-task-subtasks/${id}`, { method: "DELETE" });
}

export async function getCalendarEvents(): Promise<CalendarEvent[]> {
  return fetchApi("/api/calendar-events");
}

export async function getCompletedCalendarEvents(): Promise<CalendarEvent[]> {
  return fetchApi("/api/calendar-events/completed");
}

export async function createCalendarEvent(data: Partial<CalendarEvent>): Promise<CalendarEvent> {
  return fetchApi("/api/calendar-events", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
}

export async function updateCalendarEvent(id: string, data: Partial<CalendarEvent>): Promise<CalendarEvent> {
  return fetchApi(`/api/calendar-events/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
}

export async function deleteCalendarEvent(id: string): Promise<void> {
  return fetchApi(`/api/calendar-events/${id}`, { method: "DELETE" });
}

export async function toggleCalendarEvent(id: string): Promise<CalendarEvent> {
  return fetchApi(`/api/calendar-events/${id}/toggle`, { method: "POST" });
}

export async function restoreCalendarEvent(id: string): Promise<CalendarEvent> {
  return fetchApi(`/api/calendar-events/${id}/restore`, { method: "POST" });
}

export async function controlCalendarEventTimer(id: string, action: 'start' | 'pause' | 'reset'): Promise<CalendarEvent> {
  return fetchApi(`/api/calendar-events/${id}/timer`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action }),
  });
}

export async function cleanupExpiredCalendarEvents(): Promise<{ movedCount: number; movedEvents: any[] }> {
  return fetchApi("/api/calendar-events/cleanup", { method: "POST" });
}

export async function getRewards(): Promise<Reward[]> {
  return fetchApi("/api/rewards");
}

export async function createReward(data: Partial<Reward>): Promise<Reward> {
  return fetchApi("/api/rewards", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
}

export async function updateReward(id: string, data: Partial<Reward>): Promise<Reward> {
  return fetchApi(`/api/rewards/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
}

export async function deleteReward(id: string): Promise<void> {
  return fetchApi(`/api/rewards/${id}`, { method: "DELETE" });
}

export async function purchaseReward(id: string): Promise<any> {
  return fetchApi(`/api/rewards/${id}/purchase`, { method: "POST" });
}

export async function addRewardProgression(id: string, amount: number): Promise<any> {
  return fetchApi(`/api/rewards/${id}/add-progression`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ amount }),
  });
}

export async function getWalletBalance(): Promise<{ tickets: number; coins: number }> {
  return fetchApi("/api/wallet/balance");
}

export async function getWalletTransactions(): Promise<WalletTransaction[]> {
  return fetchApi("/api/wallet/transactions");
}

export async function createWalletTransaction(data: Partial<WalletTransaction>): Promise<WalletTransaction> {
  return fetchApi("/api/wallet/transactions", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
}

export async function getWalletStats(): Promise<any> {
  return fetchApi("/api/wallet/stats");
}

export async function getWorkTimeAnalytics(): Promise<any> {
  return fetchApi("/api/analytics/work-time");
}

export async function exportCSV(): Promise<Blob> {
  const res = await fetch("/api/export/csv", { credentials: "include" });
  if (!res.ok) throw new Error(`${res.status}: ${await res.text()}`);
  return res.blob();
}

export async function getBackups(): Promise<any[]> {
  return fetchApi("/api/backups");
}

export async function getBackupStats(): Promise<any> {
  return fetchApi("/api/backups/stats");
}

export async function createBackup(name: string): Promise<any> {
  return fetchApi("/api/backups", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name }),
  });
}

export async function downloadBackup(id: string): Promise<Blob> {
  const res = await fetch(`/api/backups/${id}/download`, { credentials: "include" });
  if (!res.ok) throw new Error(`${res.status}: ${await res.text()}`);
  return res.blob();
}

export async function deleteBackup(id: string): Promise<void> {
  return fetchApi(`/api/backups/${id}`, { method: "DELETE" });
}

export async function restoreBackup(id: string): Promise<any> {
  return fetchApi(`/api/backups/${id}/restore`, { method: "POST" });
}

export async function importCSV(file: File): Promise<any> {
  const formData = new FormData();
  formData.append("file", file);
  return fetchApi("/api/import/csv", {
    method: "POST",
    body: formData,
  });
}

export async function getWheelItems(): Promise<WheelItem[]> {
  return fetchApi("/api/wheel-items");
}

export async function createWheelItem(data: Partial<WheelItem>): Promise<WheelItem> {
  return fetchApi("/api/wheel-items", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
}

export async function updateWheelItem(id: string, data: Partial<WheelItem>): Promise<WheelItem> {
  return fetchApi(`/api/wheel-items/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
}

export async function deleteWheelItem(id: string): Promise<void> {
  return fetchApi(`/api/wheel-items/${id}`, { method: "DELETE" });
}

export async function uploadWheelImage(file: File): Promise<{ imageUrl: string }> {
  const formData = new FormData();
  formData.append("image", file);
  return fetchApi("/api/wheel-items/upload-image", {
    method: "POST",
    body: formData,
  });
}

export async function getWheelProbabilities(): Promise<any> {
  return fetchApi("/api/wheel/probabilities");
}

export async function getWheelSpins(): Promise<WheelSpin[]> {
  return fetchApi("/api/wheel/spins");
}

export async function createWheelSpin(data: Partial<WheelSpin>): Promise<WheelSpin> {
  return fetchApi("/api/wheel/spins", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
}

export async function storeWheelSpin(id: string): Promise<any> {
  return fetchApi(`/api/wheel/spins/${id}/store`, { method: "PATCH" });
}

export async function consumeWheelSpin(id: string): Promise<any> {
  return fetchApi(`/api/wheel/spins/${id}/consume`, { method: "PATCH" });
}

export async function getWheelMetrics(): Promise<any> {
  return fetchApi("/api/wheel/metrics");
}

export async function getRewardsWon(): Promise<any[]> {
  return fetchApi("/api/rewards-won");
}

export async function getActiveRewards(): Promise<ActiveReward[]> {
  return fetchApi("/api/wheel/active");
}

export async function expireActiveReward(id: string): Promise<any> {
  return fetchApi(`/api/wheel/active/${id}/expire`, { method: "PATCH" });
}

export async function deleteActiveReward(id: string): Promise<void> {
  return fetchApi(`/api/wheel/active/${id}`, { method: "DELETE" });
}

export async function getSetting(key: string): Promise<any> {
  return fetchApi(`/api/settings/${key}`);
}

export async function setSetting(key: string, value: any): Promise<any> {
  return fetchApi("/api/settings", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ key, value }),
  });
}

export async function uploadAudio(file: File): Promise<{ audioUrl: string }> {
  const formData = new FormData();
  formData.append("audio", file);
  return fetchApi("/api/audio/upload", {
    method: "POST",
    body: formData,
  });
}

export async function getXpStats(): Promise<any> {
  return fetchApi("/api/xp/stats");
}

export async function getEvolutionStages(): Promise<EvolutionStage[]> {
  return fetchApi("/api/evolution-stages");
}

export async function createEvolutionStage(data: Partial<EvolutionStage>): Promise<EvolutionStage> {
  return fetchApi("/api/evolution-stages", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
}

export async function updateEvolutionStage(id: string, data: Partial<EvolutionStage>): Promise<EvolutionStage> {
  return fetchApi(`/api/evolution-stages/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
}

export async function deleteEvolutionStage(id: string): Promise<void> {
  return fetchApi(`/api/evolution-stages/${id}`, { method: "DELETE" });
}

export async function uploadFont(file: File): Promise<{ fontUrl: string }> {
  const formData = new FormData();
  formData.append("font", file);
  return fetchApi("/api/evolution-stages/upload-font", {
    method: "POST",
    body: formData,
  });
}

export async function uploadCasinoFont(file: File): Promise<{ fontUrl: string }> {
  const formData = new FormData();
  formData.append("font", file);
  return fetchApi("/api/upload/casino-font", {
    method: "POST",
    body: formData,
  });
}

export async function getNoteChats(): Promise<NoteChat[]> {
  return fetchApi("/api/note-chats");
}

export async function getNoteChat(id: string): Promise<NoteChat> {
  return fetchApi(`/api/note-chats/${id}`);
}

export async function createNoteChat(data: Partial<NoteChat>): Promise<NoteChat> {
  return fetchApi("/api/note-chats", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
}

export async function updateNoteChat(id: string, data: Partial<NoteChat>): Promise<NoteChat> {
  return fetchApi(`/api/note-chats/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
}

export async function deleteNoteChat(id: string): Promise<void> {
  return fetchApi(`/api/note-chats/${id}`, { method: "DELETE" });
}

export async function uploadNoteChatImage(file: File): Promise<{ imageUrl: string }> {
  const formData = new FormData();
  formData.append("image", file);
  return fetchApi("/api/note-chats/upload-image", {
    method: "POST",
    body: formData,
  });
}

export async function uploadImage(file: File): Promise<{ imageUrl: string }> {
  const formData = new FormData();
  formData.append("image", file);
  return fetchApi("/api/upload", {
    method: "POST",
    body: formData,
  });
}

export async function getNotes(chatId?: string): Promise<Note[]> {
  const url = chatId ? `/api/notes?chatId=${chatId}` : "/api/notes";
  return fetchApi(url);
}

export async function getNote(id: string): Promise<Note> {
  return fetchApi(`/api/notes/${id}`);
}

export async function createNote(data: Partial<Note>): Promise<Note> {
  return fetchApi("/api/notes", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
}

export async function updateNote(id: string, data: Partial<Note>): Promise<Note> {
  return fetchApi(`/api/notes/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
}

export async function deleteNote(id: string): Promise<void> {
  return fetchApi(`/api/notes/${id}`, { method: "DELETE" });
}

export async function getDebts(): Promise<Debt[]> {
  return fetchApi("/api/debts");
}

export async function createDebt(data: Partial<Debt>): Promise<Debt> {
  return fetchApi("/api/debts", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
}

export async function updateDebt(id: string, data: Partial<Debt>): Promise<Debt> {
  return fetchApi(`/api/debts/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
}

export async function deleteDebt(id: string): Promise<void> {
  return fetchApi(`/api/debts/${id}`, { method: "DELETE" });
}

export async function getDebtPayments(debtId?: string): Promise<DebtPayment[]> {
  const url = debtId ? `/api/debt-payments?debtId=${debtId}` : "/api/debt-payments";
  return fetchApi(url);
}

export async function createDebtPayment(data: Partial<DebtPayment>): Promise<DebtPayment> {
  return fetchApi("/api/debt-payments", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
}

export async function updateDebtPayment(id: string, data: Partial<DebtPayment>): Promise<DebtPayment> {
  return fetchApi(`/api/debt-payments/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
}

export async function deleteDebtPayment(id: string): Promise<void> {
  return fetchApi(`/api/debt-payments/${id}`, { method: "DELETE" });
}

export async function getMedicationTypes(): Promise<MedicationType[]> {
  return fetchApi("/api/medication-types");
}

export async function createMedicationType(data: Partial<MedicationType>): Promise<MedicationType> {
  return fetchApi("/api/medication-types", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
}

export async function updateMedicationType(id: string, data: Partial<MedicationType>): Promise<MedicationType> {
  return fetchApi(`/api/medication-types/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
}

export async function deleteMedicationType(id: string): Promise<void> {
  return fetchApi(`/api/medication-types/${id}`, { method: "DELETE" });
}

export async function getDoseOptions(medicationTypeId?: string): Promise<DoseOption[]> {
  const url = medicationTypeId ? `/api/dose-options?medicationTypeId=${medicationTypeId}` : "/api/dose-options";
  return fetchApi(url);
}

export async function createDoseOption(data: Partial<DoseOption>): Promise<DoseOption> {
  return fetchApi("/api/dose-options", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
}

export async function updateDoseOption(id: string, data: Partial<DoseOption>): Promise<DoseOption> {
  return fetchApi(`/api/dose-options/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
}

export async function deleteDoseOption(id: string): Promise<void> {
  return fetchApi(`/api/dose-options/${id}`, { method: "DELETE" });
}

export async function getMedications(): Promise<Medication[]> {
  return fetchApi("/api/medications");
}

export async function createMedication(data: Partial<Medication>): Promise<Medication> {
  return fetchApi("/api/medications", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
}

export async function updateMedication(id: string, data: Partial<Medication>): Promise<Medication> {
  return fetchApi(`/api/medications/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
}

export async function deleteMedication(id: string): Promise<void> {
  return fetchApi(`/api/medications/${id}`, { method: "DELETE" });
}

export async function getSleepSessions(): Promise<SleepSession[]> {
  return fetchApi("/api/sleep-sessions");
}

export async function createSleepSession(data: Partial<SleepSession>): Promise<SleepSession> {
  return fetchApi("/api/sleep-sessions", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
}

export async function updateSleepSession(id: string, data: Partial<SleepSession>): Promise<SleepSession> {
  return fetchApi(`/api/sleep-sessions/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
}

export async function deleteSleepSession(id: string): Promise<void> {
  return fetchApi(`/api/sleep-sessions/${id}`, { method: "DELETE" });
}

export async function getAppSections(): Promise<AppSection[]> {
  return fetchApi("/api/app-sections");
}

export async function updateAppSection(id: string, data: Partial<AppSection>): Promise<AppSection> {
  return fetchApi(`/api/app-sections/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
}

export async function uploadSectionIcon(file: File): Promise<{ iconUrl: string }> {
  const formData = new FormData();
  formData.append("image", file);
  return fetchApi("/api/app-sections/upload-icon", {
    method: "POST",
    body: formData,
  });
}
