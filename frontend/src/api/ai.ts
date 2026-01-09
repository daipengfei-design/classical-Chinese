import apiClient from './client';

export const generateAiTranslation = async (poemId: string) => {
  const response = await apiClient.post(`/ai/translate/${poemId}`);
  return response.data.translation;
};

export const generateAiAppreciation = async (poemId: string) => {
  const response = await apiClient.post(`/ai/appreciate/${poemId}`);
  return response.data.appreciation;
};

export const aiChat = async (poemId: string, message: string, history: any[] = []) => {
  const response = await apiClient.post(`/ai/chat/${poemId}`, { message, history });
  return response.data.reply;
};

/**
 * 流式获取 AI 响应
 */
export const streamAiResponse = async (
  url: string,
  body: any,
  onChunk: (chunk: string) => void,
  onComplete: () => void,
  onError: (error: any) => void,
  method: 'GET' | 'POST' = 'POST'
) => {
  try {
    const token = localStorage.getItem('token');
    const options: RequestInit = {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { 'Authorization': `Bearer ${token}` } : {})
      }
    };

    if (method === 'POST' && body) {
      options.body = JSON.stringify(body);
    }

    const response = await fetch(`/api${url}`, options);

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const reader = response.body?.getReader();
    const decoder = new TextDecoder();

    if (!reader) throw new Error('Response body is null');

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      
      const chunk = decoder.decode(value, { stream: true });
      // SSE 格式通常是 "data: {...}\n\n"
      const lines = chunk.split('\n');
      for (const line of lines) {
        if (line.startsWith('data: ')) {
          try {
            const jsonStr = line.replace('data: ', '').trim();
            if (jsonStr) {
              const data = JSON.parse(jsonStr);
              if (data.data) {
                onChunk(data.data);
              }
            }
          } catch (e) {
            console.error('Failed to parse SSE line', line, e);
          }
        }
      }
    }
    onComplete();
  } catch (error) {
    onError(error);
  }
};
