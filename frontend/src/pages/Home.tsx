import React, { useState, useEffect } from 'react';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import { searchPoems, Poem } from '../api/poetry';
import { useAuth } from '../context/AuthContext';
import { useDisplay } from '../context/DisplayContext';

const Home: React.FC = () => {
  const { mode: displayMode, toggleMode } = useDisplay();
  const [searchParams] = useSearchParams();
  
  // 初始化状态：优先从 URL 获取（支持直接访问），其次从 sessionStorage 获取
  const getInitialState = () => {
    const q = searchParams.get('q');
    if (q) {
      return {
        keyword: q,
        author: searchParams.get('author') || '',
        dynasty: searchParams.get('dynasty') || '',
        type: searchParams.get('type') || '',
        mode: (searchParams.get('mode') as any) || 'normal',
        imagery: searchParams.get('imagery') === 'true'
      };
    }
    
    const cached = sessionStorage.getItem('lastSearch');
    if (cached) {
      const { keyword, params } = JSON.parse(cached);
      return {
        keyword: keyword || '',
        author: params?.a || '',
        dynasty: params?.d || '',
        type: params?.t || '',
        mode: params?.m || 'normal',
        imagery: params?.i || false
      };
    }
    
    return {
      keyword: '',
      author: '',
      dynasty: '',
      type: '',
      mode: 'normal',
      imagery: false
    };
  };

  const initialState = getInitialState();
  const [keyword, setKeyword] = useState(initialState.keyword);
  const [author, setAuthor] = useState(initialState.author);
  const [dynasty, setDynasty] = useState(initialState.dynasty);
  const [type, setType] = useState(initialState.type);
  const [mode, setMode] = useState<'normal' | 'flying_flower'>(initialState.mode);
  const [useImagery, setUseImagery] = useState(initialState.imagery);

  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  
  // 从缓存初始化搜索结果
  const getInitialResults = () => {
    const cached = sessionStorage.getItem('lastSearch');
    if (cached) {
      const { results } = JSON.parse(cached);
      return results || [];
    }
    return [];
  };

  const [results, setResults] = useState<Poem[]>(getInitialResults);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const fetchSuggestionsInternal = async (query: string) => {
    if (query.trim().length < 1) {
      setSuggestions([]);
      return;
    }
    try {
      const response = await fetch(`http://localhost:3000/poetry/suggest?keyword=${encodeURIComponent(query)}`);
      const data = await response.json();
      setSuggestions(data);
    } catch (e) {
      console.error('Fetch suggestions error:', e);
    }
  };

  // 搜索建议防抖逻辑
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchSuggestionsInternal(keyword);
    }, 300);

    return () => clearTimeout(timer);
  }, [keyword]);

  // 点击外部关闭建议列表
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (!(e.target as HTMLElement).closest('.group')) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // 初始加载逻辑：仅在组件挂载时执行一次
  useEffect(() => {
    if (keyword || author || dynasty || type) {
      // 如果有结果了（从缓存初始化的），就不再请求
      if (results.length > 0) {
        // 从缓存中恢复分页状态
        const cached = sessionStorage.getItem('lastSearch');
        if (cached) {
          const { hasMore: cachedHasMore, page: cachedPage } = JSON.parse(cached);
          setHasMore(cachedHasMore ?? true);
          setPage(cachedPage ?? 1);
        }
        return;
      }
      
      handleSearchInternal();
    }
  }, []);

  const performSearch = async (params: { 
    id?: string;
    keyword: string; 
    author?: string; 
    dynasty?: string; 
    type?: string; 
    mode?: 'normal' | 'flying_flower'; 
    imagery?: string;
    page?: number;
  }, isLoadMore = false) => {
    if (isLoadMore) {
      setLoadingMore(true);
    } else {
      setLoading(true);
    }

    try {
      const data = await searchPoems(params);
      const newResults = isLoadMore ? [...results, ...data.items] : data.items;
      setResults(newResults);
      setHasMore(data.page < data.totalPages);
      setPage(data.page);

      // 存储搜索关键词、完整参数和结果
      sessionStorage.setItem('lastSearch', JSON.stringify({
        keyword: params.keyword,
        params: {
          q: params.keyword,
          a: params.author || '',
          d: params.dynasty || '',
          t: params.type || '',
          m: params.mode || 'normal',
          i: params.imagery === 'true'
        },
        results: newResults,
        hasMore: data.page < data.totalPages,
        page: data.page
      }));
    } catch (error) {
      console.error('Search failed:', error);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  // 监听滚动实现无限加载
  useEffect(() => {
    const handleScroll = () => {
      if (loading || loadingMore || !hasMore) return;

      const scrollHeight = document.documentElement.scrollHeight;
      const scrollTop = document.documentElement.scrollTop;
      const clientHeight = document.documentElement.clientHeight;

      // 距离底部 100px 时加载更多
      if (scrollTop + clientHeight >= scrollHeight - 100) {
        performSearch({
          keyword,
          author,
          dynasty,
          type,
          mode,
          imagery: useImagery ? 'true' : 'false',
          page: page + 1
        }, true);
      }
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, [loading, loadingMore, hasMore, page, keyword, author, dynasty, type, mode, useImagery]);

  const handleSearchInternal = () => {
    if (!keyword.trim() && !author && !dynasty && !type) return;
    setPage(1);
    setResults([]);
    performSearch({
      id: undefined, // 普通搜索重置 ID
      keyword,
      author,
      dynasty,
      type,
      mode,
      imagery: useImagery ? 'true' : 'false',
      page: 1
    });
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    handleSearchInternal();
  };

  const highlightText = (text: string, keyword: string, highlightHtml?: string) => {
    // 1. 如果后端返回了高亮 HTML，直接使用它
    if (highlightHtml) {
      return <span dangerouslySetInnerHTML={{ __html: highlightHtml }} />;
    }

    if (!text || !keyword.trim()) return text;

    // 2. 多关键词高亮逻辑
    // 将关键词按空格拆分，并过滤掉空串
    const keywords = keyword.split(/\s+/).filter(k => k.length > 0);
    if (keywords.length === 0) return text;

    // 构建正则表达式，例如 (词1|词2|词3)
    // 需要对关键词进行转义，防止正则特殊字符崩溃
    const escapedKeywords = keywords.map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    const regex = new RegExp(`(${escapedKeywords.join('|')})`, 'gi');
    
    const parts = text.split(regex);
    
    return (
      <span>
        {parts.map((part, i) => 
          regex.test(part) ? (
            <mark key={i} className="bg-transparent text-red-600 font-bold px-0">{part}</mark>
          ) : (
            part
          )
        )}
      </span>
    );
  };

  const handleLogout = () => {
    sessionStorage.removeItem('lastSearch');
    logout();
  };

  return (
    <div className="flex flex-col items-center min-h-screen px-4 py-16 max-w-4xl mx-auto">
      <div className="absolute top-4 right-4 z-10 space-x-4 text-sm text-gray-500 flex items-center">
        {/* 简繁切换按钮 */}
        <button 
          onClick={toggleMode}
          className="px-3 py-1 border border-gray-300 rounded-md hover:border-gray-600 hover:text-gray-800 transition-all flex items-center gap-1 bg-white/50"
          title={displayMode === 'traditional' ? '当前：繁体' : '当前：简体'}
        >
          <span className={displayMode === 'traditional' ? 'font-bold text-gray-800' : ''}>繁</span>
          <span className="text-gray-300">/</span>
          <span className={displayMode === 'simplified' ? 'font-bold text-gray-800' : ''}>简</span>
        </button>

        {user ? (
          <>
            <Link to="/profile" className="hover:text-black transition-colors font-medium">
                {user.username}
            </Link>
            <button onClick={handleLogout} className="hover:text-black transition-colors">退出</button>
          </>
        ) : (
          <>
            <Link to="/login" className="hover:text-black transition-colors">登录</Link>
            <Link to="/register" className="hover:text-black transition-colors">注册</Link>
          </>
        )}
      </div>

      <h1 className="text-5xl font-bold mb-8 tracking-widest text-gray-800" style={{ fontFamily: '"Kaiti SC", "STKaiti", serif' }}>
        流觞
      </h1>
      <p className="text-gray-500 mb-12 italic">最优雅的古诗词研读平台</p>

      {/* 搜索框 */}
      <form onSubmit={handleSearch} className="w-full max-w-2xl mb-12">
        <div className="flex flex-col gap-6">
          <div className="relative group">
            <input
              type="text"
              value={keyword}
              onChange={(e) => {
                setKeyword(e.target.value);
                setShowSuggestions(true);
              }}
              onFocus={() => {
                setShowSuggestions(true);
                // 如果已经有关键词，聚焦时立即刷新一次建议列表
                if (keyword.trim()) {
                  fetchSuggestionsInternal(keyword);
                }
              }}
              placeholder="搜作者、朝代、名句，或输入“飞花令：月”..."
              className="w-full px-8 py-5 bg-white/80 backdrop-blur-xl rounded-full shadow-xl shadow-gray-200/50 border-0 focus:ring-2 focus:ring-gray-300 transition-all text-lg placeholder:text-gray-400"
            />
            <button
              type="submit"
              className="absolute right-3 top-1/2 -translate-y-1/2 px-8 py-3 bg-gray-900 text-white rounded-full hover:bg-black transition-all shadow-lg font-medium"
            >
              搜索
            </button>

            {/* 搜索建议下拉框 */}
            {showSuggestions && suggestions.length > 0 && (
              <div className="absolute top-full left-0 right-0 mt-2 bg-white/90 backdrop-blur-xl rounded-2xl shadow-2xl border border-gray-100 overflow-hidden z-50">
                {suggestions.map((s, i) => (
                  <div
                    key={i}
                    onClick={() => {
                      const t = (displayMode === 'simplified' && s.title_s) ? s.title_s : s.title;
                      const a = (displayMode === 'simplified' && s.author_s) ? s.author_s : s.author;
                      const fullKeyword = `${t} ${a}`;
                      setKeyword(fullKeyword);
                      setShowSuggestions(false);
                      // 立即触发精准搜索
                      setPage(1);
                      setResults([]);
                      performSearch({
                        id: s.id,
                        keyword: fullKeyword,
                        author,
                        dynasty,
                        type,
                        mode,
                        imagery: useImagery ? 'true' : 'false',
                        page: 1
                      });
                    }}
                    className="px-6 py-3 hover:bg-gray-50 cursor-pointer flex justify-between items-center group transition-colors"
                  >
                    <div>
                      <span className="font-medium text-gray-800 group-hover:text-black">
                        {highlightText(
                          (displayMode === 'simplified' && s.title_s) ? s.title_s : s.title,
                          keyword,
                          (displayMode === 'simplified' && s.highlight?.title_s) ? s.highlight.title_s[0] : s.highlight?.title?.[0]
                        )}
                      </span>
                      <span className="ml-3 text-sm text-gray-400">
                        {highlightText(
                          (displayMode === 'simplified' && s.author_s) ? s.author_s : s.author,
                          keyword,
                          (displayMode === 'simplified' && s.highlight?.author_s) ? s.highlight.author_s[0] : s.highlight?.author?.[0]
                        )}
                      </span>
                    </div>
                    <span className="text-xs text-gray-300 bg-gray-50 px-2 py-1 rounded">
                      {s.dynasty}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
          
          {/* 智能提示小标签 */}
          <div className="flex flex-wrap gap-2 justify-center">
            {['唐代 李白', '宋词 豪放', '飞花令：月', '苏轼', '明月'].map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => {
                  setKeyword(tag);
                  // 延时触发搜索以确保 state 已更新
                  setTimeout(() => {
                    const fakeEvent = { preventDefault: () => {} } as React.FormEvent;
                    handleSearch(fakeEvent);
                  }, 0);
                }}
                className="text-xs px-4 py-2 bg-white/50 backdrop-blur-sm text-gray-500 rounded-full hover:bg-gray-900 hover:text-white transition-all shadow-sm border border-gray-100"
              >
                {tag}
              </button>
            ))}
          </div>
        </div>
      </form>

      {/* 搜索结果 */}
      {loading ? (
        <div className="text-gray-400 animate-pulse">正在寻觅...</div>
      ) : (
        <div className="w-full grid gap-6">
          {results.map((poem) => (
            <div
              key={poem.id}
              onClick={() => navigate(`/poem/${poem.id}`)}
              className="bg-white/70 backdrop-blur-md p-6 rounded-2xl shadow-sm hover:shadow-md transition-all cursor-pointer border border-gray-100 group"
            >
              <div className="flex justify-between items-start mb-3">
                <h2 className="text-2xl font-bold text-gray-800 group-hover:text-gray-900">
                  {highlightText(
                    (displayMode === 'simplified' && poem.title_s) ? poem.title_s : (poem.title || '无题'), 
                    keyword,
                    (displayMode === 'simplified' && poem.highlight?.title_s) ? poem.highlight.title_s[0] : poem.highlight?.title?.[0]
                  )}
                </h2>
                <span className="px-3 py-1 bg-gray-100 text-gray-500 rounded-full text-xs tracking-widest">
                  {poem.dynasty}
                </span>
              </div>
              <p className="text-gray-600 mb-4 font-medium italic">
                {highlightText(
                  (displayMode === 'simplified' && poem.author_s) ? poem.author_s : poem.author, 
                  keyword,
                  (displayMode === 'simplified' && poem.highlight?.author_s) ? poem.highlight.author_s[0] : poem.highlight?.author?.[0]
                )}
              </p>
              
              {mode === 'flying_flower' && poem.matchingLines ? (
                <div className="space-y-2">
                  {poem.matchingLines.map((line, idx) => (
                    <p key={idx} className="text-gray-600 leading-relaxed border-l-2 border-gray-100 pl-4">
                      {highlightText(line, keyword)}
                    </p>
                  ))}
                </div>
              ) : (
                <div className="text-gray-700 leading-relaxed line-clamp-3">
                  {((displayMode === 'simplified' && poem.paragraphs_s) ? poem.paragraphs_s : (Array.isArray(poem.paragraphs) ? poem.paragraphs : [])).slice(0, 3).map((p: string, i: number) => (
                    <p key={i} className="mb-1">
                      {highlightText(
                        p, 
                        keyword,
                        (displayMode === 'simplified' && poem.highlight?.paragraphs_s) ? poem.highlight.paragraphs_s[i] : (poem.highlight?.paragraphs ? poem.highlight.paragraphs[i] : undefined)
                      )}
                    </p>
                  ))}
                </div>
              )}
            </div>
          ))}
          {results.length === 0 && keyword && !loading && (
            <p className="text-gray-400 text-center">未找到相关诗词，试着搜搜“明月”？</p>
          )}

          {/* 加载更多状态 */}
          {results.length > 0 && (
            <div className="py-8 text-center">
              {loadingMore ? (
                <div className="text-gray-400 animate-pulse">正在载入更多...</div>
              ) : !hasMore ? (
                <p className="text-gray-300 text-sm">—— 已加载全部 ——</p>
              ) : null}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default Home;
