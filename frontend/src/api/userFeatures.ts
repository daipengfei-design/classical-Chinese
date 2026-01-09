import apiClient from './client';

export interface Favorite {
  id: string;
  userId: string;
  poemId: string;
  created_at: string;
  poem?: any;
}

export interface Note {
  id: string;
  userId: string;
  poemId: string;
  content: string;
  created_at: string;
  updated_at: string;
  poem?: any;
}

export const addFavorite = async (poemId: string) => {
  const response = await apiClient.post(`/favorites/${poemId}`);
  return response.data;
};

export const removeFavorite = async (poemId: string) => {
  const response = await apiClient.delete(`/favorites/${poemId}`);
  return response.data;
};

export const checkFavorite = async (poemId: string) => {
  const response = await apiClient.get(`/favorites/check/${poemId}`);
  return response.data;
};

export const getFavorites = async () => {
  const response = await apiClient.get('/favorites');
  return response.data;
};

export const saveNote = async (poemId: string, content: string) => {
  const response = await apiClient.post(`/notes/${poemId}`, { content });
  return response.data;
};

export const getNote = async (poemId: string) => {
  const response = await apiClient.get(`/notes/poem/${poemId}`);
  return response.data;
};

export const getUserNotes = async () => {
  const response = await apiClient.get('/notes');
  return response.data;
};
