import React, { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { getPoemById, Poem } from '../api/poetry';
import { useAuth } from '../context/AuthContext';
import { useDisplay } from '../context/DisplayContext';
import { addFavorite, removeFavorite, checkFavorite, saveNote, getNote } from '../api/userFeatures';
import { generateAiTranslation, generateAiAppreciation, aiChat, streamAiResponse } from '../api/ai';

const Reader: React.FC = () => {
  const { mode: displayMode, toggleMode } = useDisplay();
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const [poem, setPoem] = useState<Poem | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'translation' | 'notes' | 'appreciation' | 'mynote' | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  
  // User features state
  const [isFavorite, setIsFavorite] = useState(false);
  const [noteContent, setNoteContent] = useState('');
  const [savingNote, setSavingNote] = useState(false);

  // AI features state
  const [aiLoading, setAiLoading] = useState<{[key: string]: boolean}>({});
  const [showChat, setShowChat] = useState(false);
  const [chatMessages, setChatMessages] = useState<{role: 'user' | 'assistant', content: string}[]>([]);
  const [chatInput, setChatInput] = useState('');
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatMessages]);

  useEffect(() => {
    if (id) {
      getPoemById(id)
        .then(setPoem)
        .catch(console.error)
        .finally(() => setLoading(false));
      
      if (user) {
        checkFavorite(id).then(setIsFavorite).catch(console.error);
        getNote(id).then(note => {
            if (note) setNoteContent(note.content);
        }).catch(console.error);
      }
    }
  }, [id, user]);

  // 恢复之前的状态（如果有的话）
  useEffect(() => {
    const savedState = sessionStorage.getItem('reader_redirect_state');
    if (savedState) {
      const state = JSON.parse(savedState);
      if (state.poemId === id) {
        if (state.activeTab) setActiveTab(state.activeTab);
        if (state.showChat) setShowChat(true);
        if (state.chatMessages) setChatMessages(state.chatMessages);
        // 恢复后清除，避免重复触发
        sessionStorage.removeItem('reader_redirect_state');
      }
    }
  }, [id]);

  const saveCurrentStateAndLogin = (message: string) => {
    if (confirm(message)) {
      const state = {
        poemId: id,
        activeTab,
        showChat,
        chatMessages,
        path: location.pathname
      };
      sessionStorage.setItem('reader_redirect_state', JSON.stringify(state));
      navigate('/login');
    }
  };

  const toggleFavorite = async () => {
    if (!user) {
        saveCurrentStateAndLogin('收藏功能需要登录。是否前往登录？');
        return;
    }
    try {
        if (isFavorite) {
            await removeFavorite(id!);
            setIsFavorite(false);
        } else {
            await addFavorite(id!);
            setIsFavorite(true);
        }
    } catch (error) {
        console.error('Failed to toggle favorite', error);
    }
  };

  const handleSaveNote = async () => {
    if (!user) {
        saveCurrentStateAndLogin('笔记功能需要登录。是否前往登录？');
        return;
    }
    setSavingNote(true);
    try {
        await saveNote(id!, noteContent);
        alert('笔记已保存');
    } catch (error) {
        console.error('Failed to save note', error);
        alert('保存失败');
    } finally {
        setSavingNote(false);
    }
  };

  const handleAiTranslate = async () => {
    setAiLoading(prev => ({ ...prev, translation: true }));
    setPoem(prev => prev ? { ...prev, translation: [] } : null);
    setActiveTab('translation');
    
    let currentTranslation = '';
    
    await streamAiResponse(
      `/ai/translate/stream/${id}`,
      {},
      (chunk) => {
        currentTranslation += chunk;
        const lines = currentTranslation.split('\n').filter(line => line.trim());
        setPoem(prev => prev ? { ...prev, translation: lines } : null);
      },
      () => {
        setAiLoading(prev => ({ ...prev, translation: false }));
      },
      (error) => {
        console.error('AI Translation failed', error);
        setAiLoading(prev => ({ ...prev, translation: false }));
        alert('AI 翻译失败');
      },
      'GET'
    );
  };

  const handleAiAppreciate = async () => {
    setAiLoading(prev => ({ ...prev, appreciation: true }));
    setPoem(prev => prev ? { ...prev, appreciation: '' } : null);
    setActiveTab('appreciation');

    let currentAppreciation = '';

    await streamAiResponse(
      `/ai/appreciate/stream/${id}`,
      {},
      (chunk) => {
        currentAppreciation += chunk;
        setPoem(prev => prev ? { ...prev, appreciation: currentAppreciation } : null);
      },
      () => {
        setAiLoading(prev => ({ ...prev, appreciation: false }));
      },
      (error) => {
        console.error('AI Appreciation failed', error);
        setAiLoading(prev => ({ ...prev, appreciation: false }));
        alert('AI 赏析失败');
      },
      'GET'
    );
  };

  const handleSendChat = async () => {
    if (!chatInput.trim() || aiLoading.chat) return;

    // 针对未登录用户的限制逻辑
    if (!user) {
      const guestChatCount = parseInt(localStorage.getItem('guest_chat_count') || '0');
      if (guestChatCount >= 3) {
        saveCurrentStateAndLogin('未登录用户仅限试用 3 次对话，请登录后继续体验。是否前往登录？');
        return;
      }
      localStorage.setItem('guest_chat_count', (guestChatCount + 1).toString());
    }

    const userMsg = chatInput;
    setChatInput('');
    const newMessages: {role: 'user' | 'assistant', content: string}[] = [...chatMessages, { role: 'user', content: userMsg }];
    setChatMessages([...newMessages, { role: 'assistant', content: '' }]);
    setAiLoading(prev => ({ ...prev, chat: true }));
    
    let replyContent = '';
    
    await streamAiResponse(
      `/ai/chat/stream/${id}`,
      { message: userMsg, history: chatMessages },
      (chunk) => {
        replyContent += chunk;
        setChatMessages([...newMessages, { role: 'assistant', content: replyContent }]);
      },
      () => {
        setAiLoading(prev => ({ ...prev, chat: false }));
      },
      (error) => {
        console.error('AI Chat failed', error);
        setAiLoading(prev => ({ ...prev, chat: false }));
        setChatMessages([...newMessages, { role: 'assistant', content: '抱歉，我现在无法回答，请稍后再试。' }]);
      }
    );
  };

  const toggleAudio = () => {
    if (!audioRef.current && poem?.audio_url) {
      audioRef.current = new Audio(poem.audio_url);
      audioRef.current.onended = () => setIsPlaying(false);
    }

    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
      } else {
        audioRef.current.play();
      }
      setIsPlaying(!isPlaying);
    }
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center">加载中...</div>;
  if (!poem) return <div className="min-h-screen flex items-center justify-center">未找到该诗词</div>;

  return (
    <div className="min-h-screen py-12 px-4 md:px-0 bg-[#F7F7F2]">
      <div className="max-w-3xl mx-auto bg-white shadow-xl rounded-lg overflow-hidden min-h-[80vh] relative flex flex-col">
        {/* 顶部导航 */}
        <div className="absolute top-6 left-6 z-10 flex items-center gap-4">
          <button
            onClick={() => navigate(-1)}
            className="text-gray-400 hover:text-gray-800 transition-colors flex items-center gap-1"
          >
            <span>←</span> 返回
          </button>
          <button
            onClick={toggleMode}
            className="text-xs px-2 py-1 border border-gray-200 rounded text-gray-400 hover:text-gray-600 hover:border-gray-400 transition-colors"
          >
            {displayMode === 'traditional' ? '繁 → 简' : '简 → 繁'}
          </button>
        </div>
        
        {/* 收藏按钮 */}
        <div className="absolute top-6 right-6 z-10">
            <button
                onClick={toggleFavorite}
                className={`transition-colors text-2xl ${isFavorite ? 'text-red-500' : 'text-gray-300 hover:text-red-300'}`}
                title={isFavorite ? "取消收藏" : "收藏"}
            >
                {isFavorite ? '♥' : '♡'}
            </button>
        </div>

        {/* 核心阅读区 */}
        <div className="flex-1 flex flex-col items-center justify-center p-12 bg-[#FDFBF7] relative">
          <h1 className="text-4xl font-bold mb-4 text-center tracking-widest">
            {displayMode === 'simplified' ? (poem.title_s || poem.title) : poem.title}
          </h1>
          <div className="text-sm text-gray-500 mb-12 tracking-wider">
            [{poem.dynasty}] {displayMode === 'simplified' ? (poem.author_s || poem.author) : poem.author}
          </div>

          <div className="text-xl leading-loose text-gray-800 text-center space-y-4 font-serif">
            {(() => {
              const p = displayMode === 'simplified' ? (poem.paragraphs_s || poem.paragraphs) : poem.paragraphs;
              if (Array.isArray(p)) return p.map((para, index) => <p key={index}>{para}</p>);
              if (typeof p === 'string') return <p>{p}</p>;
              return null;
            })()}
          </div>
        </div>

        {/* 底部功能区 */}
        <div className="bg-gray-50 border-t border-gray-100">
          {/* 功能按钮 */}
          <div className="flex justify-center gap-8 p-4 text-sm text-gray-600 border-b border-gray-100">
            <button 
                onClick={() => setActiveTab(activeTab === 'translation' ? null : 'translation')}
                className={`hover:text-black transition-colors ${activeTab === 'translation' ? 'text-black font-bold' : ''}`}
            >
                译文
            </button>
            <button 
                onClick={() => setActiveTab(activeTab === 'notes' ? null : 'notes')}
                className={`hover:text-black transition-colors ${activeTab === 'notes' ? 'text-black font-bold' : ''}`}
            >
                注释
            </button>
            <button 
                onClick={() => setActiveTab(activeTab === 'appreciation' ? null : 'appreciation')}
                className={`hover:text-black transition-colors ${activeTab === 'appreciation' ? 'text-black font-bold' : ''}`}
            >
                赏析
            </button>
            <button 
                onClick={() => setActiveTab(activeTab === 'mynote' ? null : 'mynote')}
                className={`hover:text-black transition-colors ${activeTab === 'mynote' ? 'text-black font-bold' : ''}`}
            >
                我的笔记
            </button>
            {poem.audio_url && (
                <button 
                    onClick={toggleAudio}
                    className={`hover:text-black transition-colors flex items-center gap-1 ${isPlaying ? 'text-red-500' : ''}`}
                >
                    {isPlaying ? '⏸ 暂停' : '▶ 朗诵'}
                </button>
            )}
          </div>

          {/* 内容展示面板 */}
          {activeTab && (
            <div className="p-8 bg-white min-h-[200px] max-h-[400px] overflow-y-auto animate-in slide-in-from-bottom-4 duration-300">
                {activeTab === 'translation' && (
                    <div className="space-y-4">
                        <div className="flex justify-between items-center mb-2">
                            <h3 className="text-lg font-bold text-gray-800">【译文】</h3>
                            {!poem.translation && (
                                <button 
                                    onClick={handleAiTranslate}
                                    disabled={aiLoading.translation}
                                    className="text-xs px-3 py-1 bg-blue-50 text-blue-600 rounded-full hover:bg-blue-100 disabled:opacity-50"
                                >
                                    {aiLoading.translation ? 'AI 翻译中...' : '✨ AI 生成译文'}
                                </button>
                            )}
                        </div>
                        {poem.translation ? (
                             Array.isArray(poem.translation) ? (
                                poem.translation.map((t: string, i: number) => <p key={i} className="text-gray-600 leading-relaxed">{t}</p>)
                             ) : (
                                 <div className="text-gray-600 leading-relaxed">{typeof poem.translation === 'string' ? poem.translation : JSON.stringify(poem.translation)}</div>
                             )
                        ) : (
                            <p className="text-gray-400 italic">暂无译文</p>
                        )}
                    </div>
                )}

                {activeTab === 'notes' && (
                    <div className="space-y-4">
                        <h3 className="text-lg font-bold mb-2 text-gray-800">【注释】</h3>
                        {poem.notes && Array.isArray(poem.notes) && poem.notes.length > 0 ? (
                            <ul className="space-y-2">
                                {poem.notes.map((note: any, i: number) => (
                                    <li key={i} className="text-gray-600">
                                        <span className="font-bold text-gray-800">{note.key}</span>：
                                        <span>{note.value}</span>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <p className="text-gray-400 italic">暂无注释</p>
                        )}
                    </div>
                )}

                {activeTab === 'appreciation' && (
                    <div className="space-y-4">
                         <div className="flex justify-between items-center mb-2">
                            <h3 className="text-lg font-bold text-gray-800">【赏析】</h3>
                            {!poem.appreciation && (
                                <button 
                                    onClick={handleAiAppreciate}
                                    disabled={aiLoading.appreciation}
                                    className="text-xs px-3 py-1 bg-purple-50 text-purple-600 rounded-full hover:bg-purple-100 disabled:opacity-50"
                                >
                                    {aiLoading.appreciation ? 'AI 生成中...' : '✨ AI 深度赏析'}
                                </button>
                            )}
                         </div>
                         {poem.appreciation ? (
                             <div className="text-gray-600 leading-relaxed whitespace-pre-wrap prose prose-sm max-w-none">
                                 {poem.appreciation}
                             </div>
                         ) : (
                             <p className="text-gray-400 italic">暂无赏析内容</p>
                         )}
                    </div>
                )}

                {activeTab === 'mynote' && (
                    <div className="space-y-4">
                        <h3 className="text-lg font-bold mb-2 text-gray-800">【我的感悟】</h3>
                        {user ? (
                            <div className="flex flex-col gap-4">
                                <textarea
                                    className="w-full p-4 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-200"
                                    rows={5}
                                    placeholder="写下你对这首诗的感悟..."
                                    value={noteContent}
                                    onChange={(e) => setNoteContent(e.target.value)}
                                />
                                <div className="flex justify-end">
                                    <button 
                                        onClick={handleSaveNote}
                                        disabled={savingNote}
                                        className="px-6 py-2 bg-black text-white rounded hover:bg-gray-800 disabled:bg-gray-400 transition-colors"
                                    >
                                        {savingNote ? '保存中...' : '保存笔记'}
                                    </button>
                                </div>
                            </div>
                        ) : (
                            <div className="text-center py-8 text-gray-500">
                                请先 <a href="/login" className="text-black underline">登录</a> 后记录笔记
                            </div>
                        )}
                    </div>
                )}
            </div>
          )}
        </div>
      </div>

      {/* AI 助手浮窗 */}
      <div className="fixed bottom-8 right-8 z-50">
        {!showChat ? (
          <button
            onClick={() => setShowChat(true)}
            className="w-16 h-16 bg-black text-white rounded-full shadow-2xl flex items-center justify-center hover:scale-110 transition-transform group"
            title="AI 助手"
          >
            <span className="text-2xl group-hover:hidden">✨</span>
            <span className="text-xs hidden group-hover:block font-bold">AI 助手</span>
          </button>
        ) : (
          <div className="w-80 md:w-96 h-[500px] bg-white rounded-2xl shadow-2xl border border-gray-100 flex flex-col overflow-hidden animate-in slide-in-from-right-8 duration-300">
            {/* 头部 */}
            <div className="p-4 bg-black text-white flex justify-between items-center">
              <div className="flex items-center gap-2">
                <span className="text-xl">✨</span>
                <span className="font-bold">AI 诗词助手</span>
              </div>
              <button onClick={() => setShowChat(false)} className="text-gray-400 hover:text-white transition-colors">✕</button>
            </div>
            
            {/* 消息区 */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50">
              {chatMessages.length === 0 && (
                <div className="text-center py-8 text-gray-400 text-sm">
                  你可以问我关于这首诗的背景、典故或情感表达。
                </div>
              )}
              {chatMessages.map((msg, i) => (
                <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[80%] p-3 rounded-2xl text-sm ${
                    msg.role === 'user' 
                      ? 'bg-black text-white rounded-br-none' 
                      : 'bg-white text-gray-800 shadow-sm border border-gray-100 rounded-bl-none'
                  }`}>
                    {msg.content}
                  </div>
                </div>
              ))}
              {aiLoading.chat && (
                <div className="flex justify-start">
                  <div className="bg-white p-3 rounded-2xl shadow-sm border border-gray-100 rounded-bl-none">
                    <div className="flex gap-1">
                      <div className="w-1.5 h-1.5 bg-gray-300 rounded-full animate-bounce"></div>
                      <div className="w-1.5 h-1.5 bg-gray-300 rounded-full animate-bounce delay-75"></div>
                      <div className="w-1.5 h-1.5 bg-gray-300 rounded-full animate-bounce delay-150"></div>
                    </div>
                  </div>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            {/* 输入区 */}
            <div className="p-4 bg-white border-t border-gray-100">
              <form 
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSendChat();
                }}
                className="flex gap-2"
              >
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="请输入您的问题..."
                  className="flex-1 bg-gray-100 border-none rounded-full px-4 py-2 text-sm focus:ring-2 focus:ring-black"
                />
                <button
                  type="submit"
                  disabled={!chatInput.trim() || aiLoading.chat}
                  className="w-10 h-10 bg-black text-white rounded-full flex items-center justify-center disabled:bg-gray-200 transition-colors"
                >
                  ↑
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Reader;
