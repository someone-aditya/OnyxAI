import React, { useRef, useState } from 'react';
import {
  FileText,
  Mic,
  MicOff,
  Paperclip,
  PanelLeftClose,
  PanelLeftOpen,
  Pin,
  Plus,
  Search,
  Send,
  RotateCcw,
  Square,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type {
  Conversation,
  MessageAttachment,
} from '../../../shared/types/onyx.ts';

interface ConversationCentreProps {
  conversations: Conversation[];
  activeConversation: Conversation;
  onSelectConversation: (id: string) => void;
  onNewConversation: () => void;
  onDeleteConversation: (id: string) => void;
  onTogglePinConversation: (id: string) => void;
  onSendMessage: (text: string, attachments: MessageAttachment[]) => void;
  onRetryMessage: (text: string, attachments: MessageAttachment[]) => void;
  isStreaming: boolean;
  onStopStreaming: () => void;
  isListening: boolean;
  liveTranscript: string;
  speechSupported: boolean;
  onToggleListening: () => void;
  isSpeaking: boolean;
  ttsMuted: boolean;
  onToggleTtsMute: () => void;
  onStopSpeaking: () => void;
}

export const ConversationCentre: React.FC<ConversationCentreProps> = ({
  conversations,
  activeConversation,
  onSelectConversation,
  onNewConversation,
  onDeleteConversation,
  onTogglePinConversation,
  onSendMessage,
  onRetryMessage,
  isStreaming,
  onStopStreaming,
  isListening,
  liveTranscript,
  speechSupported,
  onToggleListening,
  isSpeaking,
  ttsMuted,
  onToggleTtsMute,
  onStopSpeaking,
}) => {
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [inputValue, setInputValue] = useState<string>('');
  const [attachments, setAttachments] = useState<MessageAttachment[]>([]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const filteredConversations = conversations
    .filter((c) => {
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        c.title.toLowerCase().includes(q) ||
        c.messages.some((m) => m.content.toLowerCase().includes(q))
      );
    })
    .sort((a, b) => Number(b.pinned) - Number(a.pinned));

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;

    const loaded: MessageAttachment[] = [];
    for (const file of files.slice(0, 3)) {
      const id = `att_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      if (file.type.startsWith('image/')) {
        const dataUrl = await new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ''));
          reader.readAsDataURL(file);
        });
        loaded.push({
          id,
          name: file.name,
          mimeType: file.type,
          sizeBytes: file.size,
          dataUrl,
        });
      } else {
        const text = await file.text();
        loaded.push({
          id,
          name: file.name,
          mimeType: file.type || 'text/plain',
          sizeBytes: file.size,
          textPreview: text.slice(0, 6000),
        });
      }
    }
    setAttachments((prev) => [...prev, ...loaded]);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const combinedText = (inputValue || liveTranscript).trim();
    if (!combinedText && attachments.length === 0) return;
    if (isStreaming) return;

    onSendMessage(combinedText || 'Analyze the attached file.', attachments);
    setInputValue('');
    setAttachments([]);
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 60);
  };

  return (
    <div className="flex h-full w-full bg-[#0F1014] border-r border-[#262A33] overflow-hidden">
      {/* Collapsible Conversation History Rail */}
      {sidebarOpen && (
        <aside className="w-64 shrink-0 border-r border-[#262A33] bg-[#060709] flex flex-col">
          <div className="p-3.5 border-b border-[#262A33] flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={onNewConversation}
              className="flex-1 inline-flex items-center justify-center gap-2 px-3 py-2 rounded-md bg-[#171A20] hover:bg-[#262A33] border border-[#262A33] text-xs font-medium text-[#E4E7EC] transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5 text-[#38BDF8]" />
              <span>New Session</span>
            </button>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              aria-label="Collapse conversation history"
              className="p-2 rounded-md text-[#94A3B8] hover:text-[#E2E8F0] hover:bg-[#171A20]"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          </div>

          <div className="p-2.5 border-b border-[#262A33]">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#94A3B8] absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search conversations..."
                className="w-full pl-8 pr-2.5 py-1.5 bg-[#0F1014] border border-[#262A33] rounded-md text-xs text-[#E2E8F0] placeholder:text-[#64748B] focus:outline-none focus:border-[#38BDF8]"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-2 space-y-1">
            {filteredConversations.length === 0 ? (
              <p className="text-xs text-[#64748B] px-2 py-4 text-center">
                No matching conversations found.
              </p>
            ) : (
              filteredConversations.map((conv) => {
                const isActive = conv.id === activeConversation.id;
                return (
                  <div
                    key={conv.id}
                    className={`group flex items-center justify-between gap-1 px-2.5 py-2 rounded-md transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[#171A20] text-[#E4E7EC] border border-[#262A33]'
                        : 'text-[#94A3B8] hover:bg-[#0F1014] hover:text-[#E2E8F0]'
                    }`}
                    onClick={() => onSelectConversation(conv.id)}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-medium truncate">{conv.title}</div>
                      <div className="text-[11px] text-[#64748B] tabular-nums">
                        {conv.messages.length} turns · {new Date(conv.updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </div>

                    <div className="flex items-center gap-0.5 opacity-75 group-hover:opacity-100">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onTogglePinConversation(conv.id);
                        }}
                        aria-label="Pin conversation"
                        className={`p-1 rounded hover:bg-[#262A33] ${
                          conv.pinned ? 'text-[#38BDF8]' : 'text-[#64748B]'
                        }`}
                      >
                        <Pin className="w-3 h-3" />
                      </button>
                      {conversations.length > 1 && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteConversation(conv.id);
                          }}
                          aria-label="Move conversation to Recovery Centre"
                          className="p-1 rounded text-[#64748B] hover:text-red-400 hover:bg-[#262A33]"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </aside>
      )}

      {/* Main Dialogue Stream & Input Console */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Session Sub-Header */}
        <div className="h-11 px-4 border-b border-[#262A33] flex items-center justify-between gap-3 bg-[#0F1014]">
          <div className="flex items-center gap-2.5 min-w-0">
            {!sidebarOpen && (
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                aria-label="Expand conversation history"
                className="p-1.5 rounded-md text-[#94A3B8] hover:text-[#E2E8F0] hover:bg-[#171A20]"
              >
                <PanelLeftOpen className="w-4 h-4" />
              </button>
            )}
            <h2 className="text-sm font-medium text-[#E4E7EC] truncate">
              {activeConversation.title}
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isSpeaking && (
              <button
                type="button"
                onClick={onStopSpeaking}
                className="px-2.5 py-1 rounded bg-[#171A20] border border-[#38BDF8]/50 text-xs text-[#38BDF8] hover:bg-[#262A33] whitespace-nowrap shrink-0"
              >
                Interrupt Speech
              </button>
            )}
            <button
              type="button"
              onClick={onToggleTtsMute}
              title={ttsMuted ? 'Unmute ONYX Voice Output' : 'Mute ONYX Voice Output Immediately'}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded border text-xs transition-colors whitespace-nowrap shrink-0 ${
                ttsMuted
                  ? 'bg-[#171A20] border-[#262A33] text-[#94A3B8]'
                  : 'bg-[#171A20] border-[#262A33] text-[#E2E8F0] hover:border-[#38BDF8]/50'
              }`}
            >
              {ttsMuted ? <VolumeX className="w-3.5 h-3.5 text-amber-400" /> : <Volume2 className="w-3.5 h-3.5 text-[#38BDF8]" />}
              <span>{ttsMuted ? 'Voice Muted' : 'Voice Ready'}</span>
            </button>
          </div>
        </div>

        {/* Messages Stream */}
        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-6">
          {activeConversation.messages.map((msg, index) => {
            const isUser = msg.role === 'user';
            const previousMessage = index > 0 ? activeConversation.messages[index - 1] : undefined;
            const canRetry = !isUser && msg.content.startsWith('⚠️') && previousMessage?.role === 'user';
            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
              >
                {/* Unboxed Clean Metadata Line */}
                <div className="flex items-center gap-2 text-[11px] text-[#64748B] mb-1.5 px-1">
                  <span className="font-medium text-[#94A3B8]">
                    {isUser ? 'You' : 'ONYX'}
                  </span>
                  <span>·</span>
                  <span className="tabular-nums">
                    {new Date(msg.timestamp).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                  {!isUser && msg.modelUsed && (
                    <>
                      <span>·</span>
                      <span className="font-mono text-[10px] text-[#94A3B8]">
                        {msg.modelUsed}
                      </span>
                    </>
                  )}
                </div>

                <div
                  className={`max-w-[88%] rounded-lg px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                    isUser
                      ? 'bg-[#171A20] border border-[#262A33] text-[#E4E7EC]'
                      : 'bg-[#060709] border border-[#262A33] text-[#E2E8F0]'
                  }`}
                >
                  {msg.attachments && msg.attachments.length > 0 && (
                    <div className="mb-3 flex flex-wrap gap-2">
                      {msg.attachments.map((att) => (
                        <div
                          key={att.id}
                          className="rounded border border-[#262A33] bg-[#0F1014] p-2 text-xs flex items-center gap-2"
                        >
                          {att.dataUrl ? (
                            <img
                              src={att.dataUrl}
                              alt={att.name}
                              referrerPolicy="no-referrer"
                              className="w-12 h-12 object-cover rounded"
                            />
                          ) : (
                            <FileText className="w-4 h-4 text-[#38BDF8]" />
                          )}
                          <div className="max-w-[160px]">
                            <div className="truncate text-[#E2E8F0]">{att.name}</div>
                            <div className="text-[10px] text-[#64748B] tabular-nums">
                              {(att.sizeBytes / 1024).toFixed(1)} KB
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {msg.content || (isStreaming && !isUser ? 'Synthesizing response...' : '')}
                </div>
                {canRetry && previousMessage && (
                  <button
                    type="button"
                    disabled={isStreaming}
                    onClick={() => onRetryMessage(previousMessage.content, previousMessage.attachments ?? [])}
                    className="mt-2 inline-flex items-center gap-1.5 rounded-md border border-[#38BDF8]/40 bg-[#171A20] px-3 py-1.5 text-xs text-[#7DD3FC] hover:bg-[#262A33] disabled:opacity-50"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Retry request
                  </button>
                )}
              </div>
            );
          })}

          {liveTranscript && (
            <div className="rounded-lg border border-[#38BDF8]/40 bg-[#060709] px-4 py-2.5 text-xs text-[#38BDF8]">
              <span className="font-mono mr-2">LIVE TRANSCRIPT:</span>
              <span className="text-[#E2E8F0]">{liveTranscript}</span>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Bottom Command Input Console */}
        <form onSubmit={handleSubmit} className="p-3.5 border-t border-[#262A33] bg-[#060709]">
          {attachments.length > 0 && (
            <div className="mb-2.5 flex flex-wrap gap-2">
              {attachments.map((att) => (
                <div
                  key={att.id}
                  className="inline-flex items-center gap-2 px-2.5 py-1 rounded bg-[#171A20] border border-[#262A33] text-xs text-[#E2E8F0]"
                >
                  <span className="truncate max-w-[160px]">{att.name}</span>
                  <button
                    type="button"
                    onClick={() => setAttachments((prev) => prev.filter((a) => a.id !== att.id))}
                    className="text-[#94A3B8] hover:text-white"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="flex items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/*,.txt,.md,.json,.csv,.log"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title="Attach screenshot, image, or document for analysis"
              className="p-2.5 rounded-md bg-[#171A20] border border-[#262A33] text-[#94A3B8] hover:text-[#E4E7EC] hover:border-[#38BDF8]/50 transition-colors shrink-0"
            >
              <Paperclip className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onToggleListening}
              disabled={!speechSupported}
              title={
                !speechSupported
                  ? 'Browser Web Speech recognition not supported in this browser engine'
                  : isListening
                    ? 'Stop microphone listening immediately'
                    : 'Activate explicit microphone voice input'
              }
              className={`p-2.5 rounded-md border transition-colors shrink-0 ${
                isListening
                  ? 'bg-[#38BDF8]/20 border-[#38BDF8] text-[#38BDF8]'
                  : 'bg-[#171A20] border-[#262A33] text-[#94A3B8] hover:text-[#E4E7EC]'
              } disabled:opacity-40`}
            >
              {isListening ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
            </button>

            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder={
                isListening
                  ? 'Listening via microphone... speak or type command'
                  : 'Message ONYX or ask to analyze files, code, or system state...'
              }
              className="flex-1 bg-[#0F1014] border border-[#262A33] rounded-md px-3.5 py-2.5 text-sm text-[#E4E7EC] placeholder:text-[#64748B] focus:outline-none focus:border-[#38BDF8]"
            />

            {isStreaming ? (
              <button
                type="button"
                onClick={onStopStreaming}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-md bg-red-500/20 border border-red-500/50 text-xs font-medium text-red-300 hover:bg-red-500/30 transition-colors whitespace-nowrap shrink-0"
              >
                <Square className="w-3.5 h-3.5" />
                <span>Stop</span>
              </button>
            ) : (
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-md bg-[#E4E7EC] text-[#060709] hover:bg-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Send</span>
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};
