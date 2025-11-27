import React, { useState } from 'react';
import { Youtube, AlertCircle, FileText } from 'lucide-react';
import InputSection from './components/InputSection';
import VideoEmbed from './components/VideoEmbed';
import AnalysisResult from './components/AnalysisResult';
import ChatWidget from './components/ChatWidget';
import { analyzeVideoContent, extractVideoId, sendChatMessage } from './services/gemini';
import { VideoAnalysis, ChatMessage, LoadingState } from './types';

const App: React.FC = () => {
  const [loadingState, setLoadingState] = useState<LoadingState>(LoadingState.IDLE);
  const [analysis, setAnalysis] = useState<VideoAnalysis | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isChatTyping, setIsChatTyping] = useState(false);
  const [currentTranscript, setCurrentTranscript] = useState<string | undefined>(undefined);

  const handleAnalyze = async (url: string, transcript?: string) => {
    // Logic: 
    // 1. If URL exists, try to extract ID. If fails, error.
    // 2. If no URL but Transcript exists, proceed as text-only.
    // 3. If neither, do nothing.

    let videoId: string | null = null;

    if (url.trim()) {
        videoId = extractVideoId(url);
        if (!videoId) {
            setError("URL do YouTube inválida. Verifique o link ou use apenas o campo de transcrição.");
            return;
        }
    } else if (!transcript?.trim()) {
        setError("Por favor, forneça um link do YouTube ou um texto para análise.");
        return;
    }

    setLoadingState(LoadingState.ANALYZING);
    setError(null);
    setAnalysis(null);
    setChatMessages([]);
    setCurrentTranscript(transcript);

    try {
      const result = await analyzeVideoContent(url, transcript);
      setAnalysis({ ...result, videoId: videoId || undefined });
      setLoadingState(LoadingState.SUCCESS);
    } catch (err) {
      console.error(err);
      setError("Falha ao analisar o conteúdo. Tente novamente.");
      setLoadingState(LoadingState.ERROR);
    }
  };

  const handleChatMessage = async (text: string) => {
    if (!analysis) return;

    // Add user message
    const newMessage: ChatMessage = { role: 'user', text, timestamp: Date.now() };
    const updatedHistory = [...chatMessages, newMessage];
    setChatMessages(updatedHistory);
    setIsChatTyping(true);

    try {
      const responseText = await sendChatMessage(
        updatedHistory,
        text,
        { 
          url: analysis.videoId ? `https://www.youtube.com/watch?v=${analysis.videoId}` : undefined,
          summary: analysis.summary, 
          details: analysis.details,
          transcript: currentTranscript 
        }
      );
      
      setChatMessages(prev => [
        ...prev,
        { role: 'model', text: responseText, timestamp: Date.now() }
      ]);
    } catch (err) {
      setChatMessages(prev => [
        ...prev,
        { role: 'model', text: "Desculpe, tive um problema ao processar sua pergunta. Tente novamente.", timestamp: Date.now() }
      ]);
    } finally {
      setIsChatTyping(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0f0f0f] text-gray-100 pb-20">
      
      {/* Header */}
      <header className="border-b border-gray-800 bg-[#0f0f0f]/95 sticky top-0 z-50 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-red-600 p-1.5 rounded-lg">
              <Youtube size={24} className="text-white" />
            </div>
            <span className="text-xl font-bold tracking-tight">TubeMind<span className="text-red-600">AI</span></span>
          </div>
          <div className="text-sm text-gray-500">Powered by Gemini 2.5</div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        
        {/* Hero / Input */}
        <div className="text-center mb-12">
          <h1 className="text-4xl sm:text-5xl font-extrabold mb-4 bg-clip-text text-transparent bg-gradient-to-r from-white to-gray-500">
            Resuma vídeos ou textos
          </h1>
          <p className="text-lg text-gray-400 mb-8 max-w-2xl mx-auto">
            Cole um link do YouTube ou insira um texto/transcrição manualmente para que nossa IA gere um resumo e responda suas perguntas.
          </p>
          <InputSection onAnalyze={handleAnalyze} isLoading={loadingState === LoadingState.ANALYZING} />
        </div>

        {/* Error Message */}
        {error && (
          <div className="max-w-3xl mx-auto mb-8 bg-red-900/20 border border-red-800 text-red-200 p-4 rounded-lg flex items-center gap-3">
            <AlertCircle size={20} />
            <span>{error}</span>
          </div>
        )}

        {/* Results Area */}
        {analysis && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 animate-fade-in-up">
            
            {/* Left Column: Video/Placeholder & Chat */}
            <div className="lg:col-span-5 space-y-6">
              <div className="sticky top-24">
                <h3 className="text-lg font-semibold mb-3 truncate">{analysis.title || "Conteúdo Analisado"}</h3>
                
                {analysis.videoId ? (
                    <VideoEmbed videoId={analysis.videoId} />
                ) : (
                    <div className="w-full aspect-video bg-[#1f1f1f] border border-gray-800 rounded-xl flex flex-col items-center justify-center text-gray-500 p-6">
                        <FileText size={48} className="mb-2 opacity-50" />
                        <p className="text-sm">Análise baseada em texto</p>
                        <p className="text-xs mt-1 text-gray-600">(Sem vídeo vinculado)</p>
                    </div>
                )}
                
                <ChatWidget 
                  messages={chatMessages} 
                  onSendMessage={handleChatMessage}
                  isTyping={isChatTyping}
                />
              </div>
            </div>

            {/* Right Column: Analysis Content */}
            <div className="lg:col-span-7">
               <AnalysisResult data={analysis} />
            </div>

          </div>
        )}

        {/* Empty State / Loading Placeholder */}
        {loadingState === LoadingState.ANALYZING && (
          <div className="max-w-3xl mx-auto text-center py-20">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-red-600 mb-4"></div>
            <p className="text-xl text-gray-400">Processando e analisando...</p>
            <p className="text-sm text-gray-600 mt-2">Isso pode levar alguns segundos.</p>
          </div>
        )}

      </main>
    </div>
  );
};

export default App;