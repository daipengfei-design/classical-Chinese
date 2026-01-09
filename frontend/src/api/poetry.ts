import apiClient from './client';

export interface Poem {
  id: string;
  title: string;
  title_s?: string;
  author: string;
  author_s?: string;
  paragraphs: string[];
  paragraphs_s?: string[];
  dynasty?: string;
  notes?: any;
  translation?: any;
  appreciation?: string;
  audio_url?: string;
  tags?: string[];
  matchingLines?: string[]; // 飞花令匹配的行
  highlight?: {
    title?: string[];
    author?: string[];
    paragraphs?: string[];
    paragraphs_s?: string[];
  };
}

export interface SearchResult {
  items: Poem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface SearchParams {
  id?: string;
  keyword: string;
  author?: string;
  dynasty?: string;
  type?: string;
  mode?: 'normal' | 'flying_flower';
  imagery?: string;
  page?: number;
}

export const searchPoems = async (params: SearchParams | string, page = 1): Promise<SearchResult> => {
  const queryParams = typeof params === 'string' ? { keyword: params, page } : { ...params, page: params.page || page };
  const response = await apiClient.get('/poetry', {
    params: queryParams,
  });
  return response.data;
};

export const getPoemById = async (id: string): Promise<Poem> => {
  const response = await apiClient.get(`/poetry/${id}`);
  return response.data;
};

export const getSearchSuggestions = async (keyword: string): Promise<any[]> => {
  const response = await apiClient.get('/poetry/suggest', {
    params: { keyword }
  });
  return response.data;
};
