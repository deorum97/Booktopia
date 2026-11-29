export interface Folder {
  id: string;
  name: string;
  bookIds: string[];
  createdAt: number | null;
  updatedAt: number | null;
}