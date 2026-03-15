/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { Upload, Link as LinkIcon, Clock, FileAudio, FileVideo, AlertCircle, CheckCircle2, Loader2, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

type MediaInfo = {
  name: string;
  type: 'audio' | 'video';
  duration: number;
  size?: number;
};

export default function App() {
  const [url, setUrl] = useState('');
  const [mediaInfo, setMediaInfo] = useState<MediaInfo | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const getDuration = (source: string, isFile: boolean, fileName?: string): Promise<MediaInfo> => {
    return new Promise((resolve, reject) => {
      const isVideo = source.match(/\.(mp4|webm|ogg|mov)$/i) || fileName?.match(/\.(mp4|webm|ogg|mov)$/i);
      const element = document.createElement(isVideo ? 'video' : 'audio');
      
      element.preload = 'metadata';
      element.src = source;

      element.onloadedmetadata = () => {
        resolve({
          name: fileName || source.split('/').pop() || 'Remote Media',
          type: isVideo ? 'video' : 'audio',
          duration: element.duration,
        });
      };

      element.onerror = () => {
        // If it failed as audio, try as video if not already tried
        if (!isVideo) {
          const videoElement = document.createElement('video');
          videoElement.preload = 'metadata';
          videoElement.src = source;
          videoElement.onloadedmetadata = () => {
            resolve({
              name: fileName || source.split('/').pop() || 'Remote Media',
              type: 'video',
              duration: videoElement.duration,
            });
          };
          videoElement.onerror = () => reject('Could not load media. Please check the link or file format.');
        } else {
          reject('Could not load media. Please check the link or file format.');
        }
      };

      // Timeout after 10 seconds
      setTimeout(() => reject('Loading timed out. The file might be too large or the link is inaccessible.'), 10000);
    });
  };

  const handleUrlSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim()) return;

    setLoading(true);
    setError(null);
    setMediaInfo(null);

    try {
      const info = await getDuration(url, false);
      setMediaInfo(info);
    } catch (err) {
      setError(err as string);
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setLoading(true);
    setError(null);
    setMediaInfo(null);

    try {
      const objectUrl = URL.createObjectURL(file);
      const info = await getDuration(objectUrl, true, file.name);
      setMediaInfo({ ...info, size: file.size });
      // Clean up object URL after metadata is loaded
      URL.revokeObjectURL(objectUrl);
    } catch (err) {
      setError(err as string);
    } finally {
      setLoading(false);
    }
  };

  const formatSize = (bytes?: number) => {
    if (!bytes) return '';
    const mb = bytes / (1024 * 1024);
    return `${mb.toFixed(2)} MB`;
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="min-h-screen bg-[#f5f5f5] text-[#1a1a1a] font-sans p-6 md:p-12">
      <div className="max-w-2xl mx-auto">
        <header className="mb-12 text-center">
          <motion.h1 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-4xl font-light tracking-tight mb-2"
          >
            Media Duration <span className="font-semibold">Checker</span>
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="text-muted text-sm"
          >
            Paste a link or upload a file to get its exact duration in seconds.
          </motion.p>
        </header>

        <main className="space-y-6">
          {/* Input Section */}
          <section className="bg-white rounded-3xl p-8 shadow-sm border border-black/5">
            <form onSubmit={handleUrlSubmit} className="space-y-6">
              <div className="relative flex items-center">
                <div className="absolute left-4 flex items-center pointer-events-none">
                  <LinkIcon className="w-5 h-5 text-muted" />
                </div>
                <input
                  type="url"
                  placeholder="Paste direct audio or video link..."
                  className="w-full pl-12 pr-32 py-4 bg-[#f9f9f9] border-none rounded-2xl focus:ring-2 focus:ring-black/5 transition-all outline-none text-sm"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                />
                <div className="absolute right-2 flex items-center gap-1">
                  {url && (
                    <button
                      type="button"
                      onClick={() => setUrl('')}
                      className="p-2 text-[#CD5C5C] hover:opacity-80 transition-all cursor-pointer"
                      title="Clear URL"
                    >
                      <X className="w-4 h-4" strokeWidth={3} />
                    </button>
                  )}
                  <button
                    type="submit"
                    disabled={loading || !url.trim()}
                    className="px-6 py-2 bg-[#1a1a1a] text-white rounded-xl text-xs font-medium hover:bg-black/80 transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer flex items-center justify-center min-w-[80px]"
                  >
                    {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Check'}
                  </button>
                </div>
              </div>

              <div className="relative flex items-center py-2">
                <div className="flex-grow border-t border-black/5"></div>
                <span className="flex-shrink mx-4 text-xs text-muted uppercase tracking-widest font-semibold">or</span>
                <div className="flex-grow border-t border-black/5"></div>
              </div>

              <div 
                onClick={() => fileInputRef.current?.click()}
                className="group cursor-pointer border-2 border-dashed border-black/10 rounded-3xl p-10 text-center hover:border-black/20 hover:bg-[#fafafa] transition-all"
              >
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileUpload}
                  accept="audio/*,video/*"
                  className="hidden"
                />
                <div className="bg-[#f5f5f5] w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform">
                  <Upload className="w-6 h-6 text-[#1a1a1a]" />
                </div>
                <p className="text-sm font-medium mb-1">Upload Media File</p>
                <p className="text-xs text-muted">Click to browse or drag and drop</p>
              </div>
            </form>
          </section>

          {/* Results Section */}
          <AnimatePresence mode="wait">
            {loading && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="bg-white rounded-3xl p-12 flex flex-col items-center justify-center shadow-sm border border-black/5"
              >
                <Loader2 className="w-8 h-8 animate-spin mb-4 text-[#1a1a1a]" />
                <p className="text-sm text-muted">Analyzing media metadata...</p>
              </motion.div>
            )}

            {error && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                className="bg-red-50 border border-red-100 rounded-2xl p-4 flex items-start gap-3"
              >
                <AlertCircle className="w-5 h-5 text-red-500 mt-0.5" />
                <p className="text-sm text-red-700">{error}</p>
              </motion.div>
            )}

            {mediaInfo && !loading && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 20 }}
                className="bg-white rounded-3xl p-8 shadow-sm border border-black/5 overflow-hidden relative"
              >
                <div className="absolute top-0 right-0 p-4">
                  <CheckCircle2 className="w-6 h-6 text-emerald-500" />
                </div>

                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 overflow-hidden">
                  <div className="flex items-center gap-4 min-w-0 flex-1">
                    <div className="w-16 h-16 bg-[#f5f5f5] rounded-2xl flex items-center justify-center flex-shrink-0">
                      {mediaInfo.type === 'video' ? (
                        <FileVideo className="w-8 h-8 text-[#1a1a1a]" />
                      ) : (
                        <FileAudio className="w-8 h-8 text-[#1a1a1a]" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="text-lg font-semibold truncate" title={mediaInfo.name}>
                        {mediaInfo.name}
                      </h3>
                      <p className="text-xs text-muted uppercase tracking-wider font-semibold truncate">
                        {mediaInfo.type} • {formatSize(mediaInfo.size) || 'Remote Link'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 bg-[#f9f9f9] p-4 rounded-2xl border border-black/5 self-start md:self-center flex-shrink-0">
                    <div className="flex flex-col items-center px-4 border-r border-black/5">
                      <span className="text-2xl font-semibold leading-none">
                        {mediaInfo.duration.toFixed(2)}
                      </span>
                      <span className="text-[9px] uppercase tracking-widest font-bold text-muted mt-1">Seconds</span>
                    </div>
                    <div className="flex flex-col items-center px-4">
                      <span className="text-2xl font-semibold leading-none">
                        {formatTime(mediaInfo.duration)}
                      </span>
                      <span className="text-[9px] uppercase tracking-widest font-bold text-muted mt-1">Min:Sec</span>
                    </div>
                  </div>
                </div>

                <div className="mt-8 pt-6 border-t border-black/5 flex justify-between items-center">
                  <button 
                    onClick={() => {
                      setMediaInfo(null);
                      setUrl('');
                    }}
                    className="text-xs font-semibold text-muted hover:text-[#1a1a1a] transition-colors cursor-pointer"
                  >
                    Clear Result
                  </button>
                  <div className="flex gap-2">
                    <div className="w-2 h-2 rounded-full bg-emerald-500"></div>
                    <div className="w-2 h-2 rounded-full bg-emerald-500/30"></div>
                    <div className="w-2 h-2 rounded-full bg-emerald-500/10"></div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </main>

        <footer className="mt-12 text-center text-[10px] text-muted uppercase tracking-[0.2em] font-semibold">
          Built for precision • {new Date().getFullYear()}
        </footer>
      </div>
    </div>
  );
}
