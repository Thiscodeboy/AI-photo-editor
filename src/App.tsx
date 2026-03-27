/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useCallback } from 'react';
import { GoogleGenAI } from "@google/genai";
import { Upload, Wand2, Image as ImageIcon, Loader2, Download, Trash2, ArrowRight } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// Initialize Gemini AI
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export default function App() {
  const [originalImage, setOriginalImage] = useState<string | null>(null);
  const [editedImage, setEditedImage] = useState<string | null>(null);
  const [instruction, setInstruction] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setOriginalImage(event.target?.result as string);
        setEditedImage(null);
        setError(null);
      };
      reader.readAsDataURL(file);
    }
  };

  const processImage = async () => {
    if (!originalImage || !instruction) return;

    setIsProcessing(true);
    setError(null);

    try {
      const base64Data = originalImage.split(',')[1];
      const mimeType = originalImage.split(';')[0].split(':')[1];

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
          parts: [
            {
              inlineData: {
                data: base64Data,
                mimeType: mimeType,
              },
            },
            {
              text: instruction,
            },
          ],
        },
      });

      let foundImage = false;
      for (const part of response.candidates?.[0]?.content?.parts || []) {
        if (part.inlineData) {
          setEditedImage(`data:${part.inlineData.mimeType};base64,${part.inlineData.data}`);
          foundImage = true;
          break;
        }
      }

      if (!foundImage) {
        setError("The AI didn't return an edited image. Try a different instruction.");
      }
    } catch (err) {
      console.error("Error processing image:", err);
      setError("Failed to process image. Please try again.");
    } finally {
      setIsProcessing(false);
    }
  };

  const downloadImage = () => {
    if (!editedImage) return;
    const link = document.createElement('a');
    link.href = editedImage;
    link.download = 'edited-product-photo.png';
    link.click();
  };

  const reset = () => {
    setOriginalImage(null);
    setEditedImage(null);
    setInstruction('');
    setError(null);
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-[#1A1A1A] font-sans selection:bg-orange-100">
      {/* Header */}
      <header className="border-b border-gray-200 bg-white sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-orange-500 rounded-lg flex items-center justify-center">
              <Wand2 className="text-white w-5 h-5" />
            </div>
            <h1 className="font-semibold text-lg tracking-tight">Product Studio AI</h1>
          </div>
          {originalImage && (
            <button 
              onClick={reset}
              className="text-sm font-medium text-gray-500 hover:text-red-500 transition-colors flex items-center gap-1"
            >
              <Trash2 className="w-4 h-4" />
              Reset
            </button>
          )}
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Left Column: Controls */}
          <div className="lg:col-span-4 space-y-6">
            <section className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-gray-400 mb-4">1. Upload Photo</h2>
              {!originalImage ? (
                <div 
                  onClick={() => fileInputRef.current?.click()}
                  className="border-2 border-dashed border-gray-200 rounded-xl p-8 flex flex-col items-center justify-center cursor-pointer hover:border-orange-400 hover:bg-orange-50/30 transition-all group"
                >
                  <Upload className="w-10 h-10 text-gray-300 group-hover:text-orange-500 mb-3 transition-colors" />
                  <p className="text-sm font-medium text-gray-600">Click to upload product photo</p>
                  <p className="text-xs text-gray-400 mt-1">PNG, JPG up to 10MB</p>
                  <input 
                    type="file" 
                    ref={fileInputRef} 
                    onChange={handleFileUpload} 
                    className="hidden" 
                    accept="image/*"
                  />
                </div>
              ) : (
                <div className="relative rounded-xl overflow-hidden aspect-square bg-gray-50 border border-gray-100">
                  <img src={originalImage} alt="Original" className="w-full h-full object-contain" />
                  <div className="absolute top-2 left-2 bg-black/50 backdrop-blur-md text-white text-[10px] px-2 py-1 rounded uppercase font-bold">Original</div>
                </div>
              )}
            </section>

            <section className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-gray-400 mb-4">2. Instructions</h2>
              <textarea
                value={instruction}
                onChange={(e) => setInstruction(e.target.value)}
                placeholder="e.g., Remove the background and add a soft shadow. Make the colors more vibrant."
                className="w-full h-32 p-4 rounded-xl bg-gray-50 border border-gray-200 focus:border-orange-500 focus:ring-1 focus:ring-orange-500 outline-none transition-all text-sm resize-none"
                disabled={!originalImage || isProcessing}
              />
              
              <div className="mt-4 flex flex-wrap gap-2">
                {['Remove background', 'Clean up shadows', 'Vibrant colors', 'Studio lighting'].map((preset) => (
                  <button
                    key={preset}
                    onClick={() => setInstruction(preset)}
                    className="text-xs px-3 py-1.5 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-600 transition-colors"
                    disabled={!originalImage || isProcessing}
                  >
                    {preset}
                  </button>
                ))}
              </div>

              <button
                onClick={processImage}
                disabled={!originalImage || !instruction || isProcessing}
                className="w-full mt-6 bg-orange-500 hover:bg-orange-600 disabled:bg-gray-200 text-white font-semibold py-3 rounded-xl transition-all flex items-center justify-center gap-2 shadow-lg shadow-orange-500/20 active:scale-[0.98]"
              >
                {isProcessing ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Processing...
                  </>
                ) : (
                  <>
                    <Wand2 className="w-5 h-5" />
                    Apply Magic
                  </>
                )}
              </button>

              {error && (
                <p className="mt-4 text-xs text-red-500 bg-red-50 p-3 rounded-lg border border-red-100">{error}</p>
              )}
            </section>
          </div>

          {/* Right Column: Result */}
          <div className="lg:col-span-8">
            <div className="bg-white rounded-3xl p-8 shadow-sm border border-gray-100 min-h-[600px] flex flex-col">
              <div className="flex items-center justify-between mb-8">
                <h2 className="text-xl font-bold tracking-tight">Result</h2>
                {editedImage && (
                  <button 
                    onClick={downloadImage}
                    className="flex items-center gap-2 text-sm font-semibold text-orange-500 hover:text-orange-600 transition-colors"
                  >
                    <Download className="w-4 h-4" />
                    Download
                  </button>
                )}
              </div>

              <div className="flex-1 flex items-center justify-center bg-[#F1F3F5] rounded-2xl overflow-hidden relative border border-gray-200">
                <AnimatePresence mode="wait">
                  {!originalImage ? (
                    <motion.div 
                      key="empty"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="text-center p-12"
                    >
                      <ImageIcon className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                      <p className="text-gray-400 font-medium">Upload a photo to start editing</p>
                    </motion.div>
                  ) : isProcessing ? (
                    <motion.div 
                      key="loading"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="text-center"
                    >
                      <div className="relative w-24 h-24 mx-auto mb-6">
                        <div className="absolute inset-0 border-4 border-orange-100 rounded-full"></div>
                        <div className="absolute inset-0 border-4 border-orange-500 rounded-full border-t-transparent animate-spin"></div>
                        <Wand2 className="absolute inset-0 m-auto w-8 h-8 text-orange-500" />
                      </div>
                      <p className="text-gray-600 font-medium animate-pulse">AI is reimagining your photo...</p>
                    </motion.div>
                  ) : editedImage ? (
                    <motion.div 
                      key="result"
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="w-full h-full flex items-center justify-center p-4"
                    >
                      <img 
                        src={editedImage} 
                        alt="Result" 
                        className="max-w-full max-h-full object-contain shadow-2xl rounded-lg"
                      />
                    </motion.div>
                  ) : (
                    <motion.div 
                      key="preview"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="w-full h-full flex items-center justify-center p-4 opacity-50 grayscale"
                    >
                      <img 
                        src={originalImage} 
                        alt="Preview" 
                        className="max-w-full max-h-full object-contain"
                      />
                      <div className="absolute inset-0 flex items-center justify-center">
                        <div className="bg-white/90 backdrop-blur px-6 py-3 rounded-full shadow-xl border border-gray-100 flex items-center gap-3">
                          <span className="text-sm font-bold text-gray-800">Ready to edit</span>
                          <ArrowRight className="w-4 h-4 text-orange-500" />
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {editedImage && (
                <div className="mt-8 grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Original</p>
                    <div className="aspect-video bg-gray-50 rounded-lg overflow-hidden border border-gray-100">
                      <img src={originalImage} className="w-full h-full object-cover" />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-orange-400">AI Enhanced</p>
                    <div className="aspect-video bg-gray-50 rounded-lg overflow-hidden border border-orange-100">
                      <img src={editedImage} className="w-full h-full object-cover" />
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="max-w-7xl mx-auto px-4 py-12 text-center text-gray-400 text-xs">
        <p>© 2026 Product Studio AI • Powered by Gemini 2.5 Flash Image</p>
      </footer>
    </div>
  );
}
