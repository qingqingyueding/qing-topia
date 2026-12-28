/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import { Maximize2, X, Loader2, Camera, Github, ExternalLink, Search, ArrowUp, Lock, User, ChevronRight, Upload, Star, Mail, Copy, Check, MessageCircleHeart, MessagesSquare, Trash2, MapPin, Send, UserPlus, Crown, ArrowDownWideNarrow, ArrowUpNarrowWide, Shuffle, Heart, FolderHeart, ThumbsDown, ListX } from 'lucide-react';

// API base URL for Cloudflare Functions
const API_BASE = '';

// 登录令牌请求头：图片/上传接口都需要登录后才能调用
function authHeaders(): Record<string, string> {
  const token = localStorage.getItem('utopia_token');
  return token ? { Authorization: `Bearer ${token}` } : {};
}

interface CloudinaryResource {
  public_id: string;
  version: number;
  format: string;
  width: number;
  height: number;
  type: string;
  created_at: string;
}

interface CloudinaryListResponse {
  resources: CloudinaryResource[];
  updated_at: string;
}

const CATEGORIES = [
  { id: 'selfie', name: '个人写真', tag: 'selfie' },
  { id: 'aurora', name: '极光之约', tag: 'aurora' },
  { id: 'celestial', name: '天空之境', tag: 'celestial' },
  { id: 'sakura', name: '樱花写真', tag: 'sakura' },
  { id: 'dali', name: '大理之旅', tag: 'dali' },
  { id: 'cat', name: '我和猫猫', tag: 'cat' },
  { id: 'cosplay', name: 'Cosplay', tag: 'cosplay' },
  { id: 'daily', name: '每日更新', tag: 'daily' },
];

interface GalleryItemProps {
  key?: string | number;
  resource: CloudinaryResource;
  onClick: () => void;
  isFavorite?: boolean;
  onToggleFavorite?: (resource: CloudinaryResource) => void;
  isAdmin?: boolean;
  onDelete?: (resource: CloudinaryResource) => void;
  onDislike?: (resource: CloudinaryResource) => void;
}

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// 纯享按钮：点击先整页渐隐到暖棕色，再进入纯享页，与星空页同款变幻过渡
function PureButton() {
  const [fading, setFading] = useState(false);
  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    if (fading) return;
    setFading(true);
    window.setTimeout(() => { window.location.href = '/pure/'; }, 850);
  };
  return (
    <>
      {fading && createPortal(<div className="pure-fade-veil" aria-hidden="true" />, document.body)}
      <a href="/pure/" onClick={handleClick} className="vip-pure-btn" aria-label="纯享回忆">
        <Crown className="w-4 h-4" />
        <span>纯享</span>
      </a>
    </>
  );
}

// 灯绳五角星：悬在首页顶部，拉一下进入星空回忆子页
function StarPullCord({ hidden = false }: { hidden?: boolean }) {
  const [pulling, setPulling] = useState(false);
  const [fading, setFading] = useState(false);

  const handlePull = () => {
    if (pulling) return;
    setPulling(true);
    // 提前预加载星空页背景图，让渐隐结束时星空能立刻浮现
    const hero = new Image();
    hero.src = window.innerWidth > 1920 ? '/memories/hero-4k.jpg' : '/memories/hero-1920.jpg';
    // 灯绳拉下后，整页渐隐到深蓝星空色，再跳转；星空页那边会从同样的深蓝渐显，
    // 两边衔接起来就像画面变幻过去，而不是硬跳转。
    window.setTimeout(() => setFading(true), 350);
    window.setTimeout(() => {
      window.location.href = '/memories/';
    }, 1100);
  };

  if (hidden && !fading) return null;
  return (
    <>
    {fading && <div className="page-fade-veil" aria-hidden="true" />}
    <button
      type="button"
      onClick={handlePull}
      aria-label="进入星空"
      className={`star-pull-cord group ${pulling ? 'is-pulling' : ''}`}
    >
      <span className="star-pull-cord-line" aria-hidden="true" />
      <span className="star-pull-cord-star" aria-hidden="true">
        <Star className="w-9 h-9" fill="currentColor" strokeWidth={1.5} />
      </span>
      <span className="star-pull-cord-tip" aria-hidden="true">
        进入星空
      </span>
    </button>
    </>
  );
}

// 首页右下角联系入口：点击弹出联系卡片（复制邮箱 / Gmail 网页写信 / 邮件应用）。
// 不能只用 mailto：访客设备没设置默认邮件应用时，点击会毫无反应。
function ContactButton() {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const email = 'qingrainy@gmail.com';
  const subject = encodeURIComponent('来自清清乌托邦的留言');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // 剪贴板不可用时邮箱地址本身可见，可手动复制
    }
  };

  return (
    <div className="absolute bottom-20 right-4 sm:bottom-8 sm:right-8 z-20">
      {open && (
        <div className="absolute bottom-full right-0 mb-3 w-72 max-w-[calc(100vw-2rem)] rounded-2xl border border-blue-100 bg-white/95 backdrop-blur-md p-4 shadow-xl text-left">
          <p className="text-sm font-semibold text-slate-700">联系 Rain</p>
          <div className="mt-2 flex items-center justify-between gap-2 rounded-lg bg-blue-50 px-3 py-2">
            <span className="text-sm text-slate-600 break-all">{email}</span>
            <button
              type="button"
              onClick={handleCopy}
              aria-label="复制邮箱地址"
              className="shrink-0 inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? '已复制' : '复制'}
            </button>
          </div>
          <div className="mt-3 flex gap-2">
            <a
              href={`https://mail.google.com/mail/?view=cm&fs=1&to=${email}&su=${subject}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 text-center rounded-full bg-blue-600 px-3 py-2 text-sm font-medium text-white transition hover:bg-blue-700"
            >
              用 Gmail 写信
            </a>
            <a
              href={`mailto:${email}?subject=${subject}`}
              className="flex-1 text-center rounded-full border border-blue-200 px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-blue-50 hover:text-blue-600"
            >
              打开邮件应用
            </a>
          </div>
        </div>
      )}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="联系 Rain"
        aria-expanded={open}
        className="inline-flex items-center gap-2 rounded-full border border-blue-100 bg-white/70 backdrop-blur-md px-4 py-2 text-sm font-medium text-slate-600 shadow-sm transition hover:bg-white hover:text-blue-600 hover:shadow-md"
      >
        <Mail className="w-4 h-4" />
        联系
      </button>
    </div>
  );
}

// 首页左下角悄悄话入口：任何人可留言，只有登录后才能在留言板查看
function WhisperButton() {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [content, setContent] = useState('');
  const [website, setWebsite] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async () => {
    if (!content.trim() || sending) return;
    setSending(true);
    setError('');
    try {
      const res = await fetch('/api/whispers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), content: content.trim(), website }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || '发送失败，请稍后再试');
      setSent(true);
      setContent('');
    } catch (err) {
      setError(err instanceof Error ? err.message : '发送失败，请稍后再试');
    } finally {
      setSending(false);
    }
  };

  const close = () => {
    setOpen(false);
    setSent(false);
    setError('');
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="留一句悄悄话"
        className="absolute bottom-20 left-4 sm:bottom-8 sm:left-8 z-20 inline-flex items-center gap-2 rounded-full border border-indigo-100 bg-white/70 backdrop-blur-md px-4 py-2 text-sm font-medium text-slate-600 shadow-sm transition hover:bg-white hover:text-indigo-600 hover:shadow-md"
      >
        <MessageCircleHeart className="w-4 h-4" />
        悄悄话
      </button>

      {open && createPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm" onClick={close}>
          <div
            className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl text-left"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-800">留一句悄悄话</h3>
              <button type="button" onClick={close} aria-label="关闭" title="关闭" className="shrink-0 w-8 h-8 rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 hover:text-slate-700 flex items-center justify-center transition">
                <X className="w-5 h-5" />
              </button>
            </div>

            {sent ? (
              <div className="py-8 text-center">
                <MessageCircleHeart className="mx-auto w-10 h-10 text-indigo-400" />
                <p className="mt-3 text-slate-700 font-medium">悄悄话已经收好啦</p>
                <p className="mt-1 text-sm text-slate-400">只有 Rain 登录后才能看到它。</p>
                <button
                  type="button"
                  onClick={close}
                  className="mt-5 rounded-full bg-indigo-600 px-6 py-2 text-sm font-medium text-white transition hover:bg-indigo-700"
                >
                  好
                </button>
              </div>
            ) : (
              <>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={20}
                  placeholder="你的名字（可以不填，就是匿名）"
                  className="mt-4 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400"
                />
                <textarea
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  maxLength={500}
                  rows={4}
                  placeholder="想对 Rain 说的话，悄悄写在这里…"
                  className="mt-3 w-full resize-none rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400"
                />
                {/* 蜜罐：正常访客看不见，防机器人灌水 */}
                <input
                  type="text"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  tabIndex={-1}
                  autoComplete="off"
                  aria-hidden="true"
                  className="hidden"
                />
                <div className="mt-2 flex items-center justify-between">
                  <span className="text-xs text-slate-400">{content.length}/500</span>
                  <span className="text-xs text-slate-400">留言会记录你所在的城市</span>
                </div>
                {error && <p className="mt-2 text-sm text-red-500">{error}</p>}
                <button
                  type="button"
                  onClick={handleSubmit}
                  disabled={!content.trim() || sending}
                  className="mt-4 w-full inline-flex items-center justify-center gap-2 rounded-full bg-indigo-600 px-6 py-2.5 text-sm font-medium text-white transition hover:bg-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                  {sending ? '正在送出…' : '送出悄悄话'}
                </button>
              </>
            )}
          </div>
        </div>,
        document.body
      )}
    </>
  );
}

interface Whisper {
  id: number;
  name: string;
  content: string;
  city: string | null;
  region: string | null;
  country: string | null;
  created_at: string;
}

// 登录后右上角留言板：查看全部悄悄话，管理员可删除
function WhisperBoardButton() {
  const [open, setOpen] = useState(false);
  const [whispers, setWhispers] = useState<Whisper[]>([]);
  const [canDelete, setCanDelete] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/whispers', { headers: authHeaders() });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || '加载失败');
      setWhispers(data.whispers || []);
      setCanDelete(!!data.canDelete);
    } catch (err) {
      setError(err instanceof Error ? err.message : '加载失败');
    } finally {
      setLoading(false);
    }
  };

  const handleOpen = () => {
    setOpen(true);
    load();
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('确定删除这条悄悄话吗？')) return;
    try {
      const res = await fetch(`/api/whispers?id=${id}`, { method: 'DELETE', headers: authHeaders() });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || '删除失败');
      setWhispers((list) => list.filter((w) => w.id !== id));
    } catch (err) {
      alert(err instanceof Error ? err.message : '删除失败');
    }
  };

  const locationText = (w: Whisper) =>
    [w.city, w.region, w.country].filter((v, i, arr) => v && arr.indexOf(v) === i).join(' · ') || '未知地点';

  const timeText = (t: string) => {
    const d = new Date(t.replace(' ', 'T') + 'Z');
    return isNaN(d.getTime()) ? t : d.toLocaleString('zh-CN', { hour12: false });
  };

  return (
    <>
      <button
        type="button"
        onClick={handleOpen}
        className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-indigo-500 text-white rounded-full font-semibold hover:bg-indigo-600 transition-all hover:shadow-lg hover:shadow-indigo-200 active:scale-95 text-sm md:text-base"
        title="查看悄悄话留言板"
      >
        <MessagesSquare className="w-4 h-4" />
        <span className="hidden md:inline">留言板</span>
      </button>

      {open && createPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm" onClick={() => setOpen(false)}>
          <div
            className="w-full max-w-lg max-h-[85vh] flex flex-col rounded-3xl bg-white shadow-2xl text-left"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 pt-5 pb-3 border-b border-slate-100">
              <h3 className="text-lg font-bold text-slate-800">悄悄话留言板{whispers.length > 0 && `（${whispers.length}）`}</h3>
              <button type="button" onClick={() => setOpen(false)} aria-label="关闭留言板" title="关闭" className="shrink-0 w-8 h-8 rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 hover:text-slate-700 flex items-center justify-center transition">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="overflow-y-auto px-6 py-4 space-y-3">
              {loading && (
                <p className="py-8 text-center text-sm text-slate-400">
                  <Loader2 className="mx-auto mb-2 w-5 h-5 animate-spin" />
                  正在打开留言板…
                </p>
              )}
              {!loading && error && <p className="py-8 text-center text-sm text-red-500">{error}</p>}
              {!loading && !error && whispers.length === 0 && (
                <p className="py-8 text-center text-sm text-slate-400">还没有悄悄话，等第一句。</p>
              )}
              {!loading && whispers.map((w) => (
                <div key={w.id} className="rounded-2xl bg-indigo-50/60 border border-indigo-100/60 px-4 py-3">
                  <p className="text-sm text-slate-700 whitespace-pre-wrap break-words">{w.content}</p>
                  <div className="mt-2 flex items-center justify-between gap-2 text-xs text-slate-400">
                    <span className="inline-flex items-center gap-2 flex-wrap">
                      <span className="font-medium text-slate-500">{w.name}</span>
                      <span className="inline-flex items-center gap-0.5">
                        <MapPin className="w-3 h-3" />
                        {locationText(w)}
                      </span>
                      <span>{timeText(w.created_at)}</span>
                    </span>
                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => handleDelete(w.id)}
                        aria-label="删除这条悄悄话"
                        className="shrink-0 inline-flex items-center gap-1 text-red-400 hover:text-red-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        删除
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}

// 管理员添加用户：仅管理员登录后在顶栏显示
function AddUserButton() {
  const [isAdmin, setIsAdmin] = useState(false);
  const [open, setOpen] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    fetch('/api/me', { headers: authHeaders() })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => setIsAdmin(!!data?.isAdmin))
      .catch(() => setIsAdmin(false));
  }, []);

  if (!isAdmin) return null;

  const handleSubmit = async () => {
    if (!username.trim() || !password || sending) return;
    setSending(true);
    setError('');
    setMessage('');
    try {
      const res = await fetch('/api/add-user', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders() },
        body: JSON.stringify({ username: username.trim(), password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || '添加失败');
      setMessage(`用户「${username.trim()}」添加成功，可以用这个账号登录了。`);
      setUsername('');
      setPassword('');
    } catch (err) {
      setError(err instanceof Error ? err.message : '添加失败');
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="w-10 h-10 bg-violet-500 text-white rounded-full hover:bg-violet-600 transition-all hover:shadow-lg hover:shadow-violet-200 active:scale-95 flex items-center justify-center"
        title="添加用户"
        aria-label="添加用户"
      >
        <UserPlus className="w-5 h-5" />
      </button>

      {open && createPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm" onClick={() => setOpen(false)}>
          <div className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl text-left" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-800">添加用户</h3>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="关闭"
                title="关闭"
                className="shrink-0 w-8 h-8 rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 hover:text-slate-700 flex items-center justify-center transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="新用户名"
              autoComplete="off"
              className="mt-4 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-400"
            />
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="新用户密码"
              autoComplete="new-password"
              className="mt-3 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-400"
            />
            {message && <p className="mt-3 text-sm text-green-600">{message}</p>}
            {error && <p className="mt-3 text-sm text-red-500">{error}</p>}
            <button
              type="button"
              onClick={handleSubmit}
              disabled={!username.trim() || !password || sending}
              className="mt-4 w-full inline-flex items-center justify-center gap-2 rounded-full bg-violet-600 px-6 py-2.5 text-sm font-medium text-white transition hover:bg-violet-700 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserPlus className="w-4 h-4" />}
              {sending ? '正在添加…' : '添加用户'}
            </button>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}

// Gallery Item Component to manage local loading state and prevent flickering
  const GalleryItem = ({
  resource,
  onClick,
  isFavorite,
  onToggleFavorite,
  isAdmin,
  onDelete,
  onDislike
}: GalleryItemProps) => {
  const [isLoaded, setIsLoaded] = useState(false);
  const [hasError, setHasError] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);
  const CLOUDINARY_CLOUD_NAME = 'drfa9k3ql';

  useEffect(() => {
    if (imgRef.current?.complete) {
      setIsLoaded(true);
    }
  }, []);

  const getImageUrl = (res: CloudinaryResource, width?: number) => {
    if (!res.version || !res.format || !res.public_id) return '';
    const transform = width ? `c_limit,w_${width}/` : '';
    return `https://res.cloudinary.com/${CLOUDINARY_CLOUD_NAME}/image/upload/${transform}v${res.version}/${res.public_id}.${res.format}`;
  };

  const imgSrc = getImageUrl(resource, 600);

  if (!imgSrc || hasError) return null;

  return (
    <div
      className="group relative bg-slate-200/50 rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition-shadow duration-500 border border-white cursor-pointer"
      style={{ 
        aspectRatio: `${Math.max(resource.width, 1)} / ${Math.max(resource.height, 1)}`,
      }}
      onClick={onClick}
    >
      <img
        ref={imgRef}
        src={imgSrc}
        alt={resource.public_id}
        loading="lazy"
        className={`absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-all duration-700 ease-out ${
          isLoaded ? 'opacity-100' : 'opacity-0'
        }`}
        referrerPolicy="no-referrer"
        onLoad={() => setIsLoaded(true)}
        onError={() => setHasError(true)}
      />
      
      <div className="absolute top-3 right-3 z-10 flex gap-2">
        {onToggleFavorite && (
          <button
            type="button"
            aria-label={isFavorite ? '取消收藏' : '收藏'}
            title={isFavorite ? '取消收藏' : '收藏'}
            onClick={(e) => { e.stopPropagation(); onToggleFavorite(resource); }}
            className={`w-9 h-9 rounded-full flex items-center justify-center backdrop-blur-md transition-all ${isFavorite ? 'bg-rose-500 text-white shadow-lg shadow-rose-500/40' : 'bg-black/25 text-white/90 opacity-0 group-hover:opacity-100 hover:bg-rose-500 hover:text-white'}`}
          >
            <Heart className="w-4.5 h-4.5" fill={isFavorite ? 'currentColor' : 'none'} />
          </button>
        )}
        {onDislike && (
          <button
            type="button"
            aria-label="不喜欢"
            title="不喜欢"
            onClick={(e) => { e.stopPropagation(); onDislike(resource); }}
            className="w-9 h-9 rounded-full flex items-center justify-center backdrop-blur-md bg-black/25 text-white/90 opacity-0 group-hover:opacity-100 hover:bg-slate-700 hover:text-white transition-all"
          >
            <ThumbsDown className="w-4 h-4" />
          </button>
        )}
        {isAdmin && onDelete && (
          <button
            type="button"
            aria-label="删除图片"
            title="删除图片"
            onClick={(e) => { e.stopPropagation(); onDelete(resource); }}
            className="w-9 h-9 rounded-full flex items-center justify-center backdrop-blur-md bg-black/25 text-white/90 opacity-0 group-hover:opacity-100 hover:bg-red-500 hover:text-white transition-all"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}
      </div>
      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-5 pointer-events-none">
        <div className="flex items-center justify-between text-white">
          <span className="text-sm font-medium truncate pr-4">
            {resource.public_id.split('/').pop()}
          </span>
          <Maximize2 className="w-5 h-5 flex-shrink-0" />
        </div>
      </div>
    </div>
  );
};

export default function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(() => localStorage.getItem('utopia_auth') === 'true');
  const [showLogin, setShowLogin] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [isAuthenticating, setIsAuthenticating] = useState(false);

  const [columnCount, setColumnCount] = useState(4);
  const [activeCategory, setActiveCategory] = useState(CATEGORIES[0]);
  const [resources, setResources] = useState<CloudinaryResource[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [visibleCount, setVisibleCount] = useState(40);
  const [selectedImage, setSelectedImage] = useState<CloudinaryResource | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortMode, setSortMode] = useState<'random' | 'newest' | 'oldest'>(() => (localStorage.getItem('utopia_sort_mode') as 'random' | 'newest' | 'oldest') || 'random');
  const [randomSeed, setRandomSeed] = useState(0);
  const [favorites, setFavorites] = useState<CloudinaryResource[]>([]);
  const [dislikedIds, setDislikedIds] = useState<Set<string>>(new Set());
  const [dislikeTarget, setDislikeTarget] = useState<CloudinaryResource | null>(null);
  const [showDislikeList, setShowDislikeList] = useState(false);
  const [allDislikes, setAllDislikes] = useState<any[]>([]);
  const [showFavorites, setShowFavorites] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [uploadItems, setUploadItems] = useState<{ file: File; preview: string; name: string; status: 'pending' | 'done' | 'error' }[]>([]);
  const [uploadTag, setUploadTag] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Responsive column count
  useEffect(() => {
    const updateColumns = () => {
      if (window.innerWidth < 640) setColumnCount(1);
      else if (window.innerWidth < 768) setColumnCount(2);
      else if (window.innerWidth < 1024) setColumnCount(3);
      else setColumnCount(4);
    };
    updateColumns();
    window.addEventListener('resize', updateColumns);
    return () => window.removeEventListener('resize', updateColumns);
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setIsAuthenticating(true);

    try {
      const res = await fetch(`${API_BASE}/api/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username.trim(), password }),
      });

      const data = await res.json();

      if (res.ok && data.success) {
        localStorage.setItem('utopia_auth', 'true');
        localStorage.setItem('utopia_token', data.token);
        setIsLoggedIn(true);
      } else {
        setLoginError(data.error || '用户名或密码错误');
      }
    } catch {
      setLoginError('网络错误，请稍后重试');
    } finally {
      setIsAuthenticating(false);
    }
  };

  const handleLogout = () => {
    setIsLoggedIn(false);
    localStorage.removeItem('utopia_auth');
    localStorage.removeItem('utopia_token');
    setShowLogin(false);
    setResources([]);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setUploadTag(prev => prev || activeCategory.tag);
    setUploadItems(prev => [
      ...prev,
      ...files.map(file => ({
        file,
        preview: URL.createObjectURL(file),
        name: file.name.replace(/\.[^.]+$/, ''),
        status: 'pending' as const,
      })),
    ]);
    e.target.value = '';
  };

  const closeUpload = () => {
    uploadItems.forEach(i => URL.revokeObjectURL(i.preview));
    setUploadItems([]);
    setUploadProgress('');
  };

  const handleUpload = async () => {
    const pending = uploadItems.filter(i => i.status !== 'done');
    if (!pending.length) return;
    setUploading(true);
    let done = 0;
    let failed = 0;
    for (let idx = 0; idx < pending.length; idx++) {
      const item = pending[idx];
      setUploadProgress(`正在上传 ${idx + 1} / ${pending.length}：${item.name}`);
      try {
        const formData = new FormData();
        formData.append('file', item.file);
        formData.append('name', item.name || item.file.name.replace(/\.[^.]+$/, ''));
        if (uploadTag) formData.append('tags', uploadTag);
        const res = await fetch('/api/upload', { method: 'POST', body: formData, headers: authHeaders() });
        const data = await res.json().catch(() => ({}));
        if (data.success) {
          done++;
          setUploadItems(prev => prev.map(i => i.preview === item.preview ? { ...i, status: 'done' as const } : i));
        } else {
          failed++;
          setUploadItems(prev => prev.map(i => i.preview === item.preview ? { ...i, status: 'error' as const } : i));
        }
      } catch {
        failed++;
        setUploadItems(prev => prev.map(i => i.preview === item.preview ? { ...i, status: 'error' as const } : i));
      }
    }
    setUploading(false);
    setUploadProgress('');
    if (done > 0) fetchData();
    if (failed === 0) {
      closeUpload();
    } else {
      alert(`上传完成：成功 ${done} 张，失败 ${failed} 张。失败的已保留，可以重试。`);
    }
  };

  const CLOUDINARY_CLOUD_NAME = 'drfa9k3ql';

  useEffect(() => {
    if (imgRef.current?.complete) {
      setIsLoaded(true);
    }
  }, []);

  const getImageUrl = (res: CloudinaryResource, width?: number) => {
    if (!res.version || !res.format || !res.public_id) return '';
    const transform = width ? `c_limit,w_${width}/` : '';
    return `https://res.cloudinary.com/${CLOUDINARY_CLOUD_NAME}/image/upload/${transform}v${res.version}/${res.public_id}.${res.format}`;
  };

  const imgSrc = getImageUrl(resource, 600);

  if (!imgSrc || hasError) return null;

  return (
    <div
      className="group relative bg-slate-200/50 rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition-shadow duration-500 border border-white cursor-pointer"
      style={{ 
        aspectRatio: `${Math.max(resource.width, 1)} / ${Math.max(resource.height, 1)}`,
      }}
      onClick={onClick}
    >
      <img
        ref={imgRef}
        src={imgSrc}
        alt={resource.public_id}
        loading="lazy"
        className={`absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-all duration-700 ease-out ${
          isLoaded ? 'opacity-100' : 'opacity-0'
        }`}
        referrerPolicy="no-referrer"
        onLoad={() => setIsLoaded(true)}
        onError={() => setHasError(true)}
      />
      
      <div className="absolute top-3 right-3 z-10 flex gap-2">
        {onToggleFavorite && (
          <button
            type="button"
            aria-label={isFavorite ? '取消收藏' : '收藏'}
            title={isFavorite ? '取消收藏' : '收藏'}
            onClick={(e) => { e.stopPropagation(); onToggleFavorite(resource); }}
            className={`w-9 h-9 rounded-full flex items-center justify-center backdrop-blur-md transition-all ${isFavorite ? 'bg-rose-500 text-white shadow-lg shadow-rose-500/40' : 'bg-black/25 text-white/90 opacity-0 group-hover:opacity-100 hover:bg-rose-500 hover:text-white'}`}
          >
            <Heart className="w-4.5 h-4.5" fill={isFavorite ? 'currentColor' : 'none'} />
          </button>
        )}
        {onDislike && (
          <button
            type="button"
            aria-label="不喜欢"
            title="不喜欢"
            onClick={(e) => { e.stopPropagation(); onDislike(resource); }}
            className="w-9 h-9 rounded-full flex items-center justify-center backdrop-blur-md bg-black/25 text-white/90 opacity-0 group-hover:opacity-100 hover:bg-slate-700 hover:text-white transition-all"
          >
            <ThumbsDown className="w-4 h-4" />
          </button>
        )}
        {isAdmin && onDelete && (
          <button
            type="button"
            aria-label="删除图片"
            title="删除图片"
            onClick={(e) => { e.stopPropagation(); onDelete(resource); }}
            className="w-9 h-9 rounded-full flex items-center justify-center backdrop-blur-md bg-black/25 text-white/90 opacity-0 group-hover:opacity-100 hover:bg-red-500 hover:text-white transition-all"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}
      </div>
      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-5 pointer-events-none">
        <div className="flex items-center justify-between text-white">
          <span className="text-sm font-medium truncate pr-4">
            {resource.public_id.split('/').pop()}
          </span>
          <Maximize2 className="w-5 h-5 flex-shrink-0" />
        </div>
      </div>
    </div>
  );
};

export default function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(() => localStorage.getItem('utopia_auth') === 'true');
  const [showLogin, setShowLogin] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [isAuthenticating, setIsAuthenticating] = useState(false);

  const [columnCount, setColumnCount] = useState(4);
  const [activeCategory, setActiveCategory] = useState(CATEGORIES[0]);
  const [resources, setResources] = useState<CloudinaryResource[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [visibleCount, setVisibleCount] = useState(40);
  const [selectedImage, setSelectedImage] = useState<CloudinaryResource | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortMode, setSortMode] = useState<'random' | 'newest' | 'oldest'>(() => (localStorage.getItem('utopia_sort_mode') as 'random' | 'newest' | 'oldest') || 'random');
  const [randomSeed, setRandomSeed] = useState(0);
  const [favorites, setFavorites] = useState<CloudinaryResource[]>([]);
  const [dislikedIds, setDislikedIds] = useState<Set<string>>(new Set());
  const [dislikeTarget, setDislikeTarget] = useState<CloudinaryResource | null>(null);
  const [showDislikeList, setShowDislikeList] = useState(false);
  const [allDislikes, setAllDislikes] = useState<any[]>([]);
  const [showFavorites, setShowFavorites] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [uploadItems, setUploadItems] = useState<{ file: File; preview: string; name: string; status: 'pending' | 'done' | 'error' }[]>([]);
  const [uploadTag, setUploadTag] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Responsive column count
  useEffect(() => {
    const updateColumns = () => {
      if (window.innerWidth < 640) setColumnCount(1);
      else if (window.innerWidth < 768) setColumnCount(2);
      else if (window.innerWidth < 1024) setColumnCount(3);
      else setColumnCount(4);
    };
    updateColumns();
    window.addEventListener('resize', updateColumns);
    return () => window.removeEventListener('resize', updateColumns);
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setIsAuthenticating(true);

    try {
      const res = await fetch(`${API_BASE}/api/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username.trim(), password }),
      });

      const data = await res.json();

      if (res.ok && data.success) {
        localStorage.setItem('utopia_auth', 'true');
        localStorage.setItem('utopia_token', data.token);
        setIsLoggedIn(true);
      } else {
        setLoginError(data.error || '用户名或密码错误');
      }
    } catch {
      setLoginError('网络错误，请稍后重试');
    } finally {
      setIsAuthenticating(false);
    }
  };

  const handleLogout = () => {
    setIsLoggedIn(false);
    localStorage.removeItem('utopia_auth');
    localStorage.removeItem('utopia_token');
    setShowLogin(false);
    setResources([]);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadFile(file);
    setUploadPreview(URL.createObjectURL(file));
    setUploadTag(activeCategory.tag);
    const name = file.name.replace(/\.[^.]+$/, '');
    setUploadFileName(name);
  };

  const handleUpload = async () => {
    if (!uploadFile) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', uploadFile);
      formData.append('name', uploadFileName || uploadFile.name.replace(/\.[^.]+$/, ''));
      if (uploadTag) formData.append('tags', uploadTag);

      const res = await fetch('/api/upload', { method: 'POST', body: formData, headers: authHeaders() });
      const data = await res.json();

      if (data.success) {
        setUploadFile(null);
        setUploadPreview(null);
        setUploadFileName('');
        fileInputRef.current!.value = '';
        fetchData();
      } else {
        alert(data.error || '上传失败');
      }
    } catch {
      alert('网络错误');
    } finally {
      setUploading(false);
    }
  };

  const CLOUDINARY_CLOUD_NAME = 'drfa9k3ql';

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    setResources([]);
    
    try {
      const url = `/api/images?tag=${activeCategory.tag}`;
      const response = await fetch(url, { headers: authHeaders() });
      if (response.status === 401) {
        // 登录令牌过期或无效：回到未登录状态
        handleLogout();
        return;
      }
      if (!response.ok) throw new Error(`Failed to fetch image list: ${response.status} ${response.statusText}`);
      const data: CloudinaryListResponse = await response.json();
      
      if (data && Array.isArray(data.resources)) {
        setResources(shuffle(data.resources));
        setVisibleCount(40);
      } else {
        throw new Error('Invalid data format received from Cloudinary');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unknown error occurred');
    } finally {
      setLoading(false);
    }
  }, [activeCategory]);

  useEffect(() => {
    if (isLoggedIn) {
      fetchData();
    }
  }, [fetchData, isLoggedIn]);

  useEffect(() => {
    if (!isLoggedIn) return;
    fetch('/api/dislikes', { headers: authHeaders() })
      .then(r => r.ok ? r.json() : { resources: [] })
      .then(d => setDislikedIds(new Set((d.resources || []).map((r: any) => r.public_id))))
      .catch(() => {});
    fetch('/api/favorites', { headers: authHeaders() })
      .then(r => r.ok ? r.json() : { resources: [] })
      .then(d => setFavorites(Array.isArray(d.resources) ? d.resources : []))
      .catch(() => {});
    fetch('/api/me', { headers: authHeaders() })
      .then(r => r.ok ? r.json() : null)
      .then(d => setIsAdmin(!!d?.isAdmin))
      .catch(() => {});
  }, [isLoggedIn]);

  const favoriteIds = useMemo(() => new Set(favorites.map(f => f.public_id)), [favorites]);

  const toggleFavorite = useCallback(async (resource: CloudinaryResource) => {
    const isFav = favoriteIds.has(resource.public_id);
    setFavorites(prev => isFav ? prev.filter(f => f.public_id !== resource.public_id) : [resource, ...prev]);
    try {
      if (isFav) {
        await fetch(`/api/favorites?public_id=${encodeURIComponent(resource.public_id)}`, { method: 'DELETE', headers: authHeaders() });
      } else {
        await fetch('/api/favorites', {
          method: 'POST',
          headers: { ...authHeaders(), 'Content-Type': 'application/json' },
          body: JSON.stringify(resource),
        });
      }
    } catch {}
  }, [favoriteIds]);

  const deleteImage = useCallback(async (resource: CloudinaryResource) => {
    const name = resource.public_id.split('/').pop();
    if (!window.confirm(`确定要删除这张图片吗？\n\n${name}\n\n删除后无法恢复。`)) return;
    try {
      const res = await fetch(`/api/images?public_id=${encodeURIComponent(resource.public_id)}`, {
        method: 'DELETE',
        headers: authHeaders(),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        window.alert(d.error || '删除失败，请稍后再试');
        return;
      }
      setResources(prev => prev.filter(r => r.public_id !== resource.public_id));
      setFavorites(prev => prev.filter(f => f.public_id !== resource.public_id));
      setSelectedImage(prev => prev?.public_id === resource.public_id ? null : prev);
    } catch {
      window.alert('删除失败，请稍后再试');
    }
  }, []);

  const getImageUrl = (resource: CloudinaryResource, width?: number) => {
    const transform = width ? `c_limit,w_${width}/` : '';
    return `https://res.cloudinary.com/${CLOUDINARY_CLOUD_NAME}/image/upload/${transform}v${resource.version}/${resource.public_id}.${resource.format}`;
  };

  const confirmDislike = useCallback(async () => {
    if (!dislikeTarget) return;
    const resource = dislikeTarget;
    setDislikeTarget(null);
    setDislikedIds(prev => new Set(prev).add(resource.public_id));
    setFavorites(prev => prev.filter(f => f.public_id !== resource.public_id));
    setSelectedImage(prev => prev?.public_id === resource.public_id ? null : prev);
    try {
      await fetch('/api/dislikes', {
        method: 'POST',
        headers: { ...authHeaders(), 'Content-Type': 'application/json' },
        body: JSON.stringify(resource),
      });
    } catch {}
  }, [dislikeTarget]);

  const openDislikeList = useCallback(async () => {
    setShowDislikeList(true);
    try {
      const r = await fetch('/api/dislikes?all=1', { headers: authHeaders() });
      const d = r.ok ? await r.json() : { items: [] };
      setAllDislikes(Array.isArray(d.items) ? d.items : []);
    } catch { setAllDislikes([]); }
  }, []);

  const removeDislikeRecord = useCallback(async (item: any) => {
    setAllDislikes(prev => prev.filter(i => !(i.username === item.username && i.public_id === item.public_id)));
    try {
      await fetch(`/api/dislikes?public_id=${encodeURIComponent(item.public_id)}&username=${encodeURIComponent(item.username)}`, {
        method: 'DELETE', headers: authHeaders(),
      });
    } catch {}
  }, []);

  const filteredResources = useMemo(() => {
    const source = (showFavorites ? favorites : resources).filter(r => !dislikedIds.has(r.public_id));
    const base = !searchQuery.trim()
      ? source
      : source.filter(res => res.public_id.toLowerCase().includes(searchQuery.toLowerCase()));
    if (sortMode === 'random') {
      const arr = [...base];
      let seed = randomSeed * 9301 + arr.length * 49297 + 233280;
      const rand = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
      for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(rand() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
      }
      return arr;
    }
    return [...base].sort((a, b) => {
      const diff = new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
      return sortMode === 'newest' ? -diff : diff;
    });
  }, [resources, favorites, showFavorites, searchQuery, sortMode, randomSeed, dislikedIds]);

  // Infinite Scroll Logic
  useEffect(() => {
    const handleScroll = () => {
      // Infinite scroll check
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 1000) {
        if (visibleCount < filteredResources.length) {
          setVisibleCount(prev => prev + 20);
        }
      }
      
      // Scroll top button check
      setShowScrollTop(window.scrollY > 500);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, [visibleCount, filteredResources.length]);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const visibleResources = useMemo(() => filteredResources.slice(0, visibleCount), [filteredResources, visibleCount]);

  const effectiveColCount = useMemo(
    () => Math.min(columnCount, Math.max(visibleResources.length, 1)),
    [columnCount, visibleResources.length]
  );

  const columns = useMemo(() => {
    const cols: CloudinaryResource[][] = Array.from({ length: effectiveColCount }, () => []);
    const heights = Array(effectiveColCount).fill(0);

    visibleResources.forEach((resource) => {
      let shortest = 0;
      for (let i = 1; i < effectiveColCount; i++) {
        if (heights[i] < heights[shortest]) shortest = i;
      }
      cols[shortest].push(resource);
      const ratio = resource.width > 0 && resource.height > 0
        ? resource.height / resource.width
        : 1;
      heights[shortest] += ratio;
    });

    return cols;
  }, [visibleResources, effectiveColCount]);

  if (!isLoggedIn) {
    if (!showLogin) {
      return (
        <div className="min-h-screen bg-[#F0F7FF] flex flex-col items-center justify-center p-4 overflow-hidden relative">
          {/* Animated Background Elements */}
          <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-200/30 blur-[120px] rounded-full animate-pulse" />
          <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-indigo-200/30 blur-[120px] rounded-full animate-pulse delay-700" />
          
          <motion.div 
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            className="text-center z-10 max-w-2xl"
          >
            <div className="w-20 h-20 bg-blue-500 rounded-3xl flex items-center justify-center shadow-2xl shadow-blue-200 mx-auto mb-8">
              <Camera className="text-white w-10 h-10" />
            </div>
            <h1 className="text-5xl md:text-7xl font-black text-slate-900 mb-6 tracking-tighter">
              清清<span className="text-blue-500">乌托邦</span>
            </h1>
            <p className="text-lg md:text-xl text-slate-500 mb-12 leading-relaxed font-medium">
              捕捉瞬间的永恒，留住生活的美好。<br className="hidden md:block" />
              欢迎来到我的私人影像空间。
            </p>
            
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setShowLogin(true)}
              className="group px-10 py-5 bg-blue-500 text-white rounded-2xl font-bold text-xl shadow-xl shadow-blue-200 hover:bg-blue-600 transition-all flex items-center gap-3 mx-auto"
            >
              进入乌托邦
              <ChevronRight className="w-6 h-6 group-hover:translate-x-1 transition-transform" />
            </motion.button>
          </motion.div>

          <footer className="absolute bottom-8 text-slate-400 text-sm font-medium">
            © 2026 清清乌托邦 • 记录美好生活 • Rain(雨)
          </footer>

          <WhisperButton />
          <ContactButton />
        </div>
      );
    }

    return (
      <div className="min-h-screen bg-[#F0F7FF] flex items-center justify-center p-4 relative overflow-hidden">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-200/30 blur-[120px] rounded-full" />
        
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full max-w-md bg-white/80 backdrop-blur-xl p-8 md:p-10 rounded-[2.5rem] shadow-2xl border border-white z-10"
        >
          <button 
            onClick={() => setShowLogin(false)}
            className="mb-8 text-slate-400 hover:text-blue-500 flex items-center gap-2 text-sm font-semibold transition-colors"
          >
            <ChevronRight className="w-4 h-4 rotate-180" />
            返回首页
          </button>

          <h2 className="text-3xl font-bold text-slate-900 mb-2">身份验证</h2>
          <p className="text-slate-500 mb-8">请输入凭据以进入乌托邦空间</p>

          <form onSubmit={handleLogin} className="space-y-6">
            <div className="space-y-2">
              <label className="text-sm font-bold text-slate-700 ml-1">用户名</label>
              <div className="relative">
                <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full pl-12 pr-4 py-4 bg-slate-50 border border-blue-100 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-medium"
                  placeholder="请输入用户名"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-bold text-slate-700 ml-1">密码</label>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-12 pr-4 py-4 bg-slate-50 border border-blue-100 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-medium"
                  placeholder="请输入密码"
                />
              </div>
            </div>

            {loginError && (
              <motion.p 
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                className="text-red-500 text-sm font-bold text-center"
              >
                {loginError}
              </motion.p>
            )}

            <button
              type="submit"
              disabled={isAuthenticating}
              className="w-full py-5 bg-blue-500 text-white rounded-2xl font-bold text-lg shadow-lg shadow-blue-200 hover:bg-blue-600 transition-all active:scale-[0.98] disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {isAuthenticating ? (
                <Loader2 className="w-6 h-6 animate-spin" />
              ) : (
                "验证并进入"
              )}
            </button>
          </form>
        </motion.div>
      </div>
    );
  }

  if (loading && resources.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-blue-50">
        <div className="text-center">
          <Loader2 className="w-12 h-12 text-blue-500 animate-spin mx-auto mb-4" />
          <p className="text-blue-600 font-medium">正在加载清清乌托邦...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F0F7FF] text-slate-800 font-sans selection:bg-blue-200 selection:text-blue-900">
      <StarPullCord hidden={!!selectedImage} />
      {/* Header */}
      <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b border-blue-100/50">
        <div className="max-w-7xl mx-auto px-4 h-20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-500 rounded-xl flex items-center justify-center shadow-lg shadow-blue-200">
              <Camera className="text-white w-6 h-6" />
            </div>
            <h1 className="text-xl md:text-2xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent truncate">
              清清乌托邦
            </h1>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="relative hidden sm:block">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="搜索图片..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 pr-4 py-2 bg-slate-50 border border-blue-100 rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all w-48 md:w-64"
              />
            </div>
            <PureButton />
            {isAdmin && (
              <button
                type="button"
                onClick={openDislikeList}
                className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-medium bg-white text-slate-600 border border-slate-200 shadow-sm hover:bg-slate-50 transition-all"
                aria-label="不喜欢列表"
              >
                <ListX className="w-4 h-4" />不喜欢列表
              </button>
            )}
            <WhisperBoardButton />
            <AddUserButton />
            <button
              onClick={() => fileInputRef.current?.click()}
              className="w-10 h-10 bg-green-500 text-white rounded-full hover:bg-green-600 transition-all hover:shadow-lg hover:shadow-green-200 active:scale-95 flex items-center justify-center"
              title="上传图片"
            >
              <Upload className="w-5 h-5" />
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={handleFileSelect}
            />

            <button 
              onClick={handleLogout}
              className="px-5 py-2.5 bg-blue-500 text-white rounded-full font-semibold hover:bg-blue-600 transition-all hover:shadow-lg hover:shadow-blue-200 active:scale-95 text-sm md:text-base"
            >
              退出登录
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-4 py-10 md:py-16 text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <h2 className="text-3xl md:text-5xl font-extrabold text-slate-900 mb-4 tracking-tight">
            捕捉瞬间，留住美好
          </h2>
          {resources.length > 0 && (
            <p className="text-xs text-slate-400 mb-2">共发现 {resources.length} 张图片</p>
          )}
          <p className="text-base md:text-lg text-slate-500 max-w-2xl mx-auto mb-8 leading-relaxed px-4">
            欢迎来到我的个人影像空间。这里记录了生活中的点滴回忆与独特视角。
          </p>

          {/* Search Mobile */}
          <div className="sm:hidden mb-8 px-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="搜索图片..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-3 bg-white border border-blue-100 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 shadow-sm"
              />
            </div>
          </div>

          {/* Categories Tabs */}
          <div className="flex flex-wrap justify-center gap-2 md:gap-3 px-4">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                onClick={() => { setShowFavorites(false); setActiveCategory(cat); }}
                className={`px-4 py-2 md:px-6 md:py-2.5 rounded-full text-sm md:text-base font-medium transition-all duration-300 ${
                  !showFavorites && activeCategory.id === cat.id
                    ? 'bg-blue-500 text-white shadow-lg shadow-blue-200'
                    : 'bg-white text-slate-600 hover:bg-blue-50 border border-blue-50'
                }`}
              >
                {cat.name}
              </button>
            ))}
            <button
              onClick={() => { setShowFavorites(true); setVisibleCount(40); }}
              className={`inline-flex items-center gap-1.5 px-4 py-2 md:px-6 md:py-2.5 rounded-full text-sm md:text-base font-medium transition-all duration-300 ${
                showFavorites
                  ? 'bg-rose-500 text-white shadow-lg shadow-rose-200'
                  : 'bg-white text-rose-500 hover:bg-rose-50 border border-rose-100'
              }`}
            >
              <FolderHeart className="w-4 h-4" />收藏夹{favorites.length > 0 ? ` (${favorites.length})` : ''}
            </button>
          </div>

          {/* 按日期排序切换 */}
          <div className="flex justify-center gap-2 md:gap-3 mt-5 px-4">
            <button
              type="button"
              onClick={() => { setSortMode('random'); localStorage.setItem('utopia_sort_mode', 'random'); setRandomSeed(v => v + 1); setVisibleCount(40); }}
              className={`inline-flex items-center gap-2 px-5 py-2 rounded-full text-sm font-medium border shadow-sm transition-all ${sortMode === 'random' ? 'bg-blue-500 text-white border-blue-500 shadow-blue-200' : 'bg-white text-slate-600 border-blue-100 hover:bg-blue-50'}`}
              aria-label="全部随机"
            >
              <Shuffle className="w-4 h-4" />全部随机
            </button>
            <button
              type="button"
              onClick={() => { setSortMode(m => { const next = m === 'newest' ? 'oldest' : 'newest'; localStorage.setItem('utopia_sort_mode', next); return next; }); setVisibleCount(40); }}
              className={`inline-flex items-center gap-2 px-5 py-2 rounded-full text-sm font-medium border shadow-sm transition-all ${sortMode !== 'random' ? 'bg-blue-500 text-white border-blue-500 shadow-blue-200' : 'bg-white text-slate-600 border-blue-100 hover:bg-blue-50'}`}
              aria-label="切换日期排序"
            >
              {sortMode === 'oldest'
                ? <><ArrowUpNarrowWide className="w-4 h-4" />最早优先</>
                : <><ArrowDownWideNarrow className="w-4 h-4" />最新优先</>}
            </button>
          </div>
        </motion.div>
      </section>

      {/* Gallery Grid */}
      <main className="max-w-7xl mx-auto px-4 pb-20">
        {loading && resources.length === 0 ? (
          <div className="py-20 flex flex-col items-center justify-center">
            <Loader2 className="w-10 h-10 text-blue-500 animate-spin mb-4" />
            <p className="text-blue-600 font-medium">正在加载 {activeCategory.name}...</p>
          </div>
        ) : error ? (
          <div className="py-20 text-center">
            <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <X className="w-8 h-8 text-red-400" />
            </div>
            <p className="text-slate-500 mb-4">加载失败: {error}</p>
            <button 
              onClick={() => window.location.reload()}
              className="px-6 py-2 bg-blue-500 text-white rounded-full hover:bg-blue-600 transition-colors"
            >
              重试
            </button>
          </div>
        ) : filteredResources.length === 0 ? (
          <div className="py-20 text-center">
            <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Search className="w-8 h-8 text-slate-300" />
            </div>
            <p className="text-slate-500">{showFavorites && !searchQuery ? '收藏夹还是空的，看到喜欢的图片点爱心收藏吧' : `未找到与 "${searchQuery}" 相关的图片`}</p>
          </div>
        ) : (
          <div 
            className="grid gap-6" 
            style={{ 
              gridTemplateColumns: `repeat(${effectiveColCount}, minmax(0, 1fr))`,
            }}
          >
            {columns.map((column, colIndex) => (
              <div key={colIndex} className="flex flex-col gap-6">
                {column.map((resource) => (
                  <GalleryItem
                    key={resource.public_id}
                    resource={resource}
                    onClick={() => setSelectedImage(resource)}
                    isFavorite={favoriteIds.has(resource.public_id)}
                    onToggleFavorite={toggleFavorite}
                    isAdmin={isAdmin}
                    onDelete={deleteImage}
                    onDislike={setDislikeTarget}
                  />
                ))}
              </div>
            ))}
          </div>
        )}

        {/* Infinite Scroll Indicator */}
        {visibleCount < filteredResources.length && (
          <div className="mt-12 flex justify-center py-8">
            <Loader2 className="w-8 h-8 text-blue-300 animate-spin" />
          </div>
        )}
      </main>

      {/* Upload Modal（支持多张） */}
      <AnimatePresence>
        {uploadItems.length > 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4"
            onClick={() => !uploading && closeUpload()}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white rounded-3xl p-6 max-w-lg w-full max-h-[88vh] flex flex-col shadow-2xl"
              onClick={e => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold text-slate-900">上传图片（{uploadItems.length} 张）</h3>
                {!uploading && (
                  <button onClick={closeUpload} aria-label="关闭">
                    <X className="w-5 h-5 text-slate-400" />
                  </button>
                )}
              </div>

              <div className="overflow-y-auto flex flex-col gap-3 pr-1 mb-4">
                {uploadItems.map(item => (
                  <div key={item.preview} className="flex items-center gap-3 bg-slate-50 rounded-2xl p-2">
                    <img src={item.preview} alt="预览" className="w-16 h-16 object-cover rounded-xl flex-shrink-0" />
                    <input
                      type="text"
                      value={item.name}
                      disabled={uploading || item.status === 'done'}
                      onChange={e => setUploadItems(prev => prev.map(i => i.preview === item.preview ? { ...i, name: e.target.value } : i))}
                      className="flex-1 min-w-0 px-3 py-2 bg-white border border-blue-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 font-medium text-sm"
                      placeholder="图片名称"
                    />
                    {item.status === 'done' && <span className="text-green-500 text-xs font-bold flex-shrink-0">已上传</span>}
                    {item.status === 'error' && <span className="text-red-500 text-xs font-bold flex-shrink-0">失败</span>}
                    {!uploading && item.status !== 'done' && (
                      <button
                        type="button"
                        aria-label="移除"
                        onClick={() => { URL.revokeObjectURL(item.preview); setUploadItems(prev => prev.filter(i => i.preview !== item.preview)); }}
                        className="w-8 h-8 rounded-full bg-white border border-slate-200 flex items-center justify-center text-slate-400 hover:text-red-500 flex-shrink-0"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>

              {!uploading && (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full py-2.5 mb-4 rounded-2xl border-2 border-dashed border-blue-200 text-blue-500 font-medium hover:bg-blue-50 transition-colors"
                >
                  + 继续添加图片
                </button>
              )}

              <label className="text-sm font-bold text-slate-700 ml-1 block mb-1">分类标签（全部上传到这个分类）</label>
              <select
                value={uploadTag}
                onChange={e => setUploadTag(e.target.value)}
                disabled={uploading}
                className="w-full px-4 py-3 bg-slate-50 border border-blue-100 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-medium mb-5"
              >
                {CATEGORIES.map(cat => (
                  <option key={cat.id} value={cat.tag}>{cat.name}</option>
                ))}
              </select>

              <button
                onClick={handleUpload}
                disabled={uploading}
                className="w-full py-4 bg-green-500 text-white rounded-2xl font-bold text-lg shadow-lg shadow-green-200 hover:bg-green-600 transition-all active:scale-[0.98] disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {uploading ? (
                  <><Loader2 className="w-6 h-6 animate-spin" /><span className="text-base">{uploadProgress}</span></>
                ) : (
                  `上传 ${uploadItems.filter(i => i.status !== 'done').length} 张到 ` + (CATEGORIES.find(c => c.tag === uploadTag)?.name || '')
                )}
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Footer */}
      <footer className="bg-white border-t border-blue-100 py-12">
        <div className="max-w-7xl mx-auto px-4 flex flex-col md:flex-row items-center justify-between gap-8">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
              <Camera className="text-blue-500 w-5 h-5" />
            </div>
            <span className="font-bold text-slate-800">清清乌托邦</span>
          </div>
          
          <p className="text-slate-400 text-sm">
            © {new Date().getFullYear()} 清清乌托邦. All rights reserved.
          </p>

          <div className="flex items-center gap-4">
            <a href="#" className="w-10 h-10 rounded-full bg-slate-50 flex items-center justify-center text-slate-400 hover:text-blue-500 hover:bg-blue-50 transition-all">
              <Github className="w-5 h-5" />
            </a>
            <a href="#" className="w-10 h-10 rounded-full bg-slate-50 flex items-center justify-center text-slate-400 hover:text-blue-500 hover:bg-blue-50 transition-all">
              <ExternalLink className="w-5 h-5" />
            </a>
          </div>
        </div>
      </footer>

      {/* Back to Top Button */}
      <AnimatePresence>
        {showScrollTop && (
          <motion.button
            initial={{ opacity: 0, scale: 0.5, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.5, y: 20 }}
            onClick={scrollToTop}
            className="fixed bottom-8 right-8 z-40 w-12 h-12 bg-blue-500 text-white rounded-full flex items-center justify-center shadow-lg shadow-blue-200 hover:bg-blue-600 transition-colors active:scale-95"
            aria-label="回到顶部"
          >
            <ArrowUp className="w-6 h-6" />
          </motion.button>
        )}
      </AnimatePresence>

      {/* Lightbox */}
      <AnimatePresence>
        {selectedImage && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/95 backdrop-blur-sm p-4 md:p-10"
            onClick={() => setSelectedImage(null)}
          >
            <motion.button
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              className="absolute top-6 right-6 z-[60] w-12 h-12 bg-white/10 hover:bg-white/20 text-white rounded-full flex items-center justify-center backdrop-blur-md transition-colors"
              onClick={() => setSelectedImage(null)}
            >
              <X className="w-6 h-6" />
            </motion.button>
            <div className="absolute top-6 left-6 z-[60] flex gap-3">
              <button
                type="button"
                aria-label={favoriteIds.has(selectedImage.public_id) ? '取消收藏' : '收藏'}
                title={favoriteIds.has(selectedImage.public_id) ? '取消收藏' : '收藏'}
                onClick={(e) => { e.stopPropagation(); toggleFavorite(selectedImage); }}
                className={`w-12 h-12 rounded-full flex items-center justify-center backdrop-blur-md transition-colors ${favoriteIds.has(selectedImage.public_id) ? 'bg-rose-500 text-white' : 'bg-white/10 hover:bg-rose-500 text-white'}`}
              >
                <Heart className="w-5 h-5" fill={favoriteIds.has(selectedImage.public_id) ? 'currentColor' : 'none'} />
              </button>
              <button
                type="button"
                aria-label="不喜欢"
                title="不喜欢"
                onClick={(e) => { e.stopPropagation(); setDislikeTarget(selectedImage); }}
                className="w-12 h-12 bg-white/10 hover:bg-slate-700 text-white rounded-full flex items-center justify-center backdrop-blur-md transition-colors"
              >
                <ThumbsDown className="w-5 h-5" />
              </button>
              {isAdmin && (
                <button
                  type="button"
                  aria-label="删除图片"
                  title="删除图片"
                  onClick={(e) => { e.stopPropagation(); deleteImage(selectedImage); }}
                  className="w-12 h-12 bg-white/10 hover:bg-red-500 text-white rounded-full flex items-center justify-center backdrop-blur-md transition-colors"
                >
                  <Trash2 className="w-5 h-5" />
                </button>
              )}
            </div>

            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="relative max-w-full max-h-full flex items-center justify-center"
              onClick={e => e.stopPropagation()}
            >
              <img
                src={getImageUrl(selectedImage)}
                alt="Full preview"
                className="max-w-full max-h-[85vh] object-contain rounded-lg shadow-2xl"
                referrerPolicy="no-referrer"
              />
              
              <div className="absolute -bottom-16 left-0 right-0 text-center">
                <p className="text-white font-medium text-lg mb-1">
                  {selectedImage.public_id.split('/').pop()}
                </p>
                <p className="text-slate-400 text-sm">
                  {selectedImage.width} × {selectedImage.height} • {selectedImage.format.toUpperCase()}
                </p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 不喜欢确认弹窗 */}
      {dislikeTarget && createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4" onClick={() => setDislikeTarget(null)}>
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl text-center" onClick={e => e.stopPropagation()}>
            <div className="w-14 h-14 mx-auto mb-4 rounded-full bg-slate-100 flex items-center justify-center">
              <ThumbsDown className="w-6 h-6 text-slate-500" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-2">不喜欢这张图片？</h3>
            <p className="text-sm text-slate-500 mb-6 leading-relaxed">
              确认后，这张图片将不再对你显示<br />（其他用户不受影响）
            </p>
            <div className="flex gap-3">
              <button type="button" onClick={() => setDislikeTarget(null)}
                className="flex-1 py-2.5 rounded-full bg-slate-100 text-slate-600 font-medium hover:bg-slate-200 transition-colors">取消</button>
              <button type="button" onClick={confirmDislike}
                className="flex-1 py-2.5 rounded-full bg-slate-800 text-white font-medium hover:bg-slate-900 transition-colors">确认不喜欢</button>
            </div>
          </div>
        </div>, document.body)}

      {/* 管理员：所有用户不喜欢列表 */}
      {showDislikeList && createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4" onClick={() => setShowDislikeList(false)}>
          <div className="bg-white rounded-3xl p-6 max-w-2xl w-full max-h-[85vh] flex flex-col shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-slate-900">不喜欢列表（全部用户）</h3>
              <button type="button" onClick={() => setShowDislikeList(false)}
                className="w-9 h-9 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 hover:bg-slate-200" aria-label="关闭">
                <X className="w-5 h-5" />
              </button>
            </div>
            {allDislikes.length === 0 ? (
              <p className="text-slate-400 text-sm text-center py-10">还没有用户标记不喜欢的图片</p>
            ) : (
              <div className="overflow-y-auto flex flex-col gap-3 pr-1">
                {allDislikes.map((item, i) => (
                  <div key={i} className="flex items-center gap-4 bg-slate-50 rounded-2xl p-3">
                    <img
                      src={`https://res.cloudinary.com/drfa9k3ql/image/upload/c_limit,w_160/v${item.version}/${item.public_id}.${item.format}`}
                      alt=""
                      className="w-16 h-16 object-cover rounded-xl flex-shrink-0"
                      referrerPolicy="no-referrer"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-slate-800 truncate">{item.public_id.split('/').pop()}</p>
                      <p className="text-xs text-slate-400 mt-1">用户 {item.username} · {String(item.created_at || '').replace('T', ' ').slice(0, 16)}</p>
                    </div>
                    <button type="button" onClick={() => removeDislikeRecord(item)}
                      className="px-3 py-1.5 rounded-full text-xs font-medium bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 flex-shrink-0">移除记录</button>
                    <button type="button" onClick={() => deleteImage(item)}
                      className="px-3 py-1.5 rounded-full text-xs font-medium bg-red-50 border border-red-100 text-red-500 hover:bg-red-500 hover:text-white flex-shrink-0">删除图片</button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>, document.body)}
    </div>
  );
}
