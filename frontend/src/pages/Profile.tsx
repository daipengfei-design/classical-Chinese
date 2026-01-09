import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { getFavorites, getUserNotes, Favorite, Note } from '../api/userFeatures';
import { Link, useNavigate } from 'react-router-dom';

const Profile: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [favorites, setFavorites] = useState<Favorite[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [activeTab, setActiveTab] = useState<'favorites' | 'notes'>('favorites');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }

    const fetchData = async () => {
      try {
        const [favData, noteData] = await Promise.all([getFavorites(), getUserNotes()]);
        setFavorites(favData);
        setNotes(noteData);
      } catch (error) {
        console.error('Failed to fetch user data', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [user, navigate]);

  if (!user) return null;

  return (
    <div className="min-h-screen bg-[#F7F7F2] py-12 px-4 relative">
      <div className="max-w-4xl mx-auto">
        {/* 返回首页 */}
        <div className="mb-6">
          <Link
            to="/"
            className="text-gray-400 hover:text-gray-800 transition-colors flex items-center gap-1"
          >
            <span>←</span> 返回首页
          </Link>
        </div>

        <div className="bg-white shadow rounded-lg p-8 mb-8 flex items-center justify-between">
          <div className="flex items-center gap-6">
            <div className="w-20 h-20 bg-gray-200 rounded-full flex items-center justify-center text-3xl text-gray-500">
              {user.username.charAt(0).toUpperCase()}
            </div>
            <div>
              <h1 className="text-2xl font-bold">{user.username}</h1>
              <p className="text-gray-500">{user.email}</p>
            </div>
          </div>
          <button 
            onClick={logout}
            className="px-4 py-2 border border-gray-300 rounded hover:bg-gray-50 transition-colors"
          >
            退出登录
          </button>
        </div>

        <div className="bg-white shadow rounded-lg overflow-hidden min-h-[500px]">
          <div className="flex border-b border-gray-100">
            <button
              onClick={() => setActiveTab('favorites')}
              className={`flex-1 py-4 text-center transition-colors ${
                activeTab === 'favorites' ? 'bg-[#FDFBF7] font-bold border-b-2 border-black' : 'hover:bg-gray-50'
              }`}
            >
              我的收藏 ({favorites.length})
            </button>
            <button
              onClick={() => setActiveTab('notes')}
              className={`flex-1 py-4 text-center transition-colors ${
                activeTab === 'notes' ? 'bg-[#FDFBF7] font-bold border-b-2 border-black' : 'hover:bg-gray-50'
              }`}
            >
              我的笔记 ({notes.length})
            </button>
          </div>

          <div className="p-8">
            {loading ? (
              <div className="text-center py-12 text-gray-500">加载中...</div>
            ) : (
              <>
                {activeTab === 'favorites' && (
                  <div className="space-y-4">
                    {favorites.length === 0 ? (
                      <div className="text-center py-12 text-gray-500">暂无收藏</div>
                    ) : (
                      favorites.map((fav) => (
                        <div key={fav.id} className="p-4 border border-gray-100 rounded hover:shadow-sm transition-shadow">
                          <Link to={`/poem/${fav.poemId}`} className="flex justify-between items-center group">
                            <div>
                                <h3 className="font-bold text-lg group-hover:text-blue-800 transition-colors">
                                    {fav.poem?.title || '未知诗词'}
                                </h3>
                                <p className="text-gray-500 text-sm">
                                    [{fav.poem?.dynasty}] {fav.poem?.author}
                                </p>
                            </div>
                            <span className="text-xs text-gray-400">
                                收藏于 {new Date(fav.created_at).toLocaleDateString()}
                            </span>
                          </Link>
                        </div>
                      ))
                    )}
                  </div>
                )}

                {activeTab === 'notes' && (
                  <div className="space-y-4">
                    {notes.length === 0 ? (
                      <div className="text-center py-12 text-gray-500">暂无笔记</div>
                    ) : (
                      notes.map((note) => (
                        <div key={note.id} className="p-4 border border-gray-100 rounded hover:shadow-sm transition-shadow">
                          <Link to={`/poem/${note.poemId}`} className="block group">
                            <div className="flex justify-between items-start mb-2">
                                <div>
                                    <h3 className="font-bold text-lg group-hover:text-blue-800 transition-colors">
                                        {note.poem?.title || '未知诗词'}
                                    </h3>
                                    <p className="text-gray-500 text-sm">
                                        [{note.poem?.dynasty}] {note.poem?.author}
                                    </p>
                                </div>
                                <span className="text-xs text-gray-400">
                                    更新于 {new Date(note.updated_at).toLocaleDateString()}
                                </span>
                            </div>
                            <div className="bg-gray-50 p-3 rounded text-gray-700 text-sm line-clamp-2">
                                {note.content}
                            </div>
                          </Link>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;
