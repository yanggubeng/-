import * as React from 'react';
import { useState, useEffect } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Progress } from "@/components/ui/progress";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { QRCodeSVG } from 'qrcode.react';
import { format } from "date-fns";
import { Calendar as CalendarIcon, Loader2, QrCode, Trash2, CheckCircle2, XCircle, Clock, ArrowRight, LayoutDashboard, UserCircle, Download } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { toast, Toaster } from "sonner";
import { toPng } from 'html-to-image';
import { SERVICE_TYPES, URGENCY_LEVELS, type QueueItem } from './types';
import { cn } from '@/lib/utils';

export default function App() {
  const [activeTab, setActiveTab] = useState("user");
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [myTicket, setMyTicket] = useState<QueueItem | null>(null);
  const [viewingTicketId, setViewingTicketId] = useState<string | null>(null);
  const [viewingTicketData, setViewingTicketData] = useState<QueueItem | null>(null);
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState(false);
  const [adminPassword, setAdminPassword] = useState("");
  const [showPasswordDialog, setShowPasswordDialog] = useState(false);
  const [showSuccessDialog, setShowSuccessDialog] = useState(false);
  const ticketRef = React.useRef<HTMLDivElement>(null);

  const handleAdminAccess = () => {
    if (isAdminAuthenticated) {
      setActiveTab('admin');
    } else {
      setShowPasswordDialog(true);
    }
  };

  const verifyPassword = () => {
    if (adminPassword === "0000") {
      setIsAdminAuthenticated(true);
      setActiveTab('admin');
      setShowPasswordDialog(false);
      setAdminPassword("");
      toast.success("管理后台已解锁");
    } else {
      toast.error("密码错误");
    }
  };

  // Form state
  const [formData, setFormData] = useState({
    type: "",
    urgency: "日常" as any,
    deadline: undefined as Date | undefined,
  });
  const [rejectionInput, setRejectionInput] = useState<{ [key: string]: string }>({});
  const [adminEditState, setAdminEditState] = useState<{ [key: string]: { urgency?: string, deadline?: Date } }>({});

  const fetchQueue = async () => {
    try {
      const res = await fetch('/api/queue');
      const data = await res.json();
      setQueue(data);
    } catch (err) {
      toast.error("获取数据失败");
    }
  };

  useEffect(() => {
    fetchQueue();
    const interval = setInterval(fetchQueue, 5000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (viewingTicketId) {
      const fetchTicket = async () => {
        try {
          const res = await fetch(`/api/queue/${viewingTicketId}`);
          if (res.ok) {
            const data = await res.json();
            setViewingTicketData(data);
          }
        } catch (err) {
          console.error(err);
        }
      };
      fetchTicket();
      const interval = setInterval(fetchTicket, 3000);
      return () => clearInterval(interval);
    }
  }, [viewingTicketId]);

  const updateUrgency = async (id: string, urgency: string) => {
    try {
      await fetch(`/api/queue/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ urgency }),
      });
      toast.success("紧急程度已更新");
      fetchQueue();
    } catch (err) {
      toast.error("更新失败");
    }
  };

  const updateDeadline = async (id: string, deadline: Date) => {
    try {
      await fetch(`/api/queue/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ deadline: format(deadline, 'yyyy-MM-dd') }),
      });
      toast.success("截止日期已更新");
      fetchQueue();
    } catch (err) {
      toast.error("更新失败");
    }
  };

  const exportTicketAsImage = async () => {
    if (ticketRef.current === null) return;
    try {
      const dataUrl = await toPng(ticketRef.current, { cacheBust: true, backgroundColor: '#0A0A0B' });
      const link = document.createElement('a');
      link.download = `QueueFlow-${myTicket?.queueNumber || 'ticket'}.png`;
      link.href = dataUrl;
      link.click();
      toast.success("图片已导出");
    } catch (err) {
      toast.error("导出失败");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.type || !formData.deadline) {
      toast.error("请填写完整信息");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/queue', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          deadline: format(formData.deadline, 'yyyy-MM-dd'),
        }),
      });
      const data = await res.json();
      setMyTicket(data);
      setShowSuccessDialog(true);
      toast.success("预约成功！您的号码是 " + data.queueNumber);
      setFormData({ type: "", urgency: "日常", deadline: undefined });
      fetchQueue();
    } catch (err) {
      toast.error("提交失败");
    } finally {
      setLoading(false);
    }
  };

  const updateStatus = async (id: string, status: string) => {
    try {
      const body: any = { status };
      if (status === '已驳回' && rejectionInput[id]) {
        body.rejectionReason = rejectionInput[id];
      }
      
      await fetch(`/api/queue/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      toast.success("状态已更新");
      fetchQueue();
    } catch (err) {
      toast.error("更新失败");
    }
  };

  const updateProgress = async (id: string, progress: number) => {
    try {
      await fetch(`/api/queue/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ progress }),
      });
      fetchQueue();
    } catch (err) {
      toast.error("更新失败");
    }
  };

  const deleteItem = async (id: string) => {
    try {
      await fetch(`/api/queue/${id}`, { method: 'DELETE' });
      toast.success("已删除");
      fetchQueue();
    } catch (err) {
      toast.error("删除失败");
    }
  };

  const getUrgencyBadge = (urgency: string) => {
    switch (urgency) {
      case '加急': return <Badge className="bg-accent-priority/10 text-accent-priority border-none text-[11px] font-bold uppercase">加急</Badge>;
      case '紧急': return <Badge className="bg-accent-urgent/10 text-accent-urgent border-none text-[11px] font-bold uppercase">紧急</Badge>;
      default: return <Badge className="bg-accent-success/10 text-accent-success border-none text-[11px] font-bold uppercase">日常</Badge>;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case '待处理': return <Badge variant="outline" className="border-border-custom text-ink-secondary text-[11px]"><Clock className="w-3 h-3 mr-1" /> 待处理</Badge>;
      case '进行中': return <Badge variant="outline" className="border-accent/30 text-accent text-[11px]"><Loader2 className="w-3 h-3 mr-1 animate-spin" /> 进行中</Badge>;
      case '已完成': return <Badge variant="outline" className="border-accent-success/30 text-accent-success text-[11px]"><CheckCircle2 className="w-3 h-3 mr-1" /> 已完成</Badge>;
      case '已驳回': return <Badge variant="outline" className="border-accent-priority/30 text-accent-priority text-[11px]"><XCircle className="w-3 h-3 mr-1" /> 已驳回</Badge>;
      default: return null;
    }
  };

  return (
    <div className="flex h-screen bg-bg text-ink-primary overflow-hidden font-sans">
      <Toaster position="top-center" theme="dark" />
      
      {/* Sidebar */}
      <nav className="w-[72px] bg-surface border-r border-border-custom flex flex-col items-center py-6 gap-8 shrink-0">
        <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center cursor-pointer transition-all", activeTab === 'user' ? "bg-accent text-white" : "bg-surface-accent text-ink-secondary opacity-60 hover:opacity-100")} onClick={() => setActiveTab('user')}>
          <UserCircle className="w-5 h-5" />
        </div>
        <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center cursor-pointer transition-all", activeTab === 'admin' ? "bg-accent text-white" : "bg-surface-accent text-ink-secondary opacity-60 hover:opacity-100")} onClick={handleAdminAccess}>
          <LayoutDashboard className="w-5 h-5" />
        </div>
        <div className="w-10 h-10 rounded-xl bg-surface-accent text-ink-secondary opacity-60 flex items-center justify-center cursor-not-allowed">
          <QrCode className="w-5 h-5" />
        </div>
      </nav>

      {/* Admin Password Dialog */}
      <Dialog open={showPasswordDialog} onOpenChange={setShowPasswordDialog}>
        <DialogContent className="bg-surface border-border-custom text-ink-primary sm:max-w-[300px]">
          <DialogHeader>
            <DialogTitle>请输入管理员密码</DialogTitle>
          </DialogHeader>
          <div className="py-4 space-y-4">
            <Input 
              type="password" 
              placeholder="输入密码" 
              className="bg-bg border-border-custom text-white"
              value={adminPassword}
              onChange={(e) => setAdminPassword(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && verifyPassword()}
            />
            <Button className="w-full bg-white text-slate-950 font-bold" onClick={verifyPassword}>
              解锁后台
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Booking Success Dialog */}
      <Dialog open={showSuccessDialog} onOpenChange={setShowSuccessDialog}>
        <DialogContent className="bg-surface border-border-custom text-ink-primary sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle className="text-center text-xl">预约成功</DialogTitle>
          </DialogHeader>
          {myTicket && (
            <div className="py-6 flex flex-col items-center space-y-6">
              <div ref={ticketRef} className="flex flex-col items-center space-y-6 p-6 bg-bg rounded-2xl border border-border-custom w-full">
                <div className="bg-white p-4 rounded-2xl shadow-xl">
                  <QRCodeSVG 
                    value={`${window.location.origin}?ticketId=${myTicket.id}`} 
                    size={180}
                    level="H"
                    includeMargin={false}
                  />
                </div>
                
                <div className="text-center space-y-2">
                  <div className="text-[11px] uppercase tracking-widest text-ink-secondary">您的排号</div>
                  <div className="text-5xl font-black text-white tracking-tighter">{myTicket.queueNumber}</div>
                </div>

                <div className="w-full space-y-4 bg-surface/50 p-4 rounded-xl border border-border-custom">
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-ink-secondary">业务类型</span>
                    <span className="text-sm font-medium text-white">{myTicket.type}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-ink-secondary">紧急程度</span>
                    {getUrgencyBadge(myTicket.urgency)}
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-ink-secondary">当前状态</span>
                    {getStatusBadge(myTicket.status)}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 w-full">
                <Button 
                  variant="outline"
                  className="h-12 border-border-custom text-slate-950 bg-white hover:bg-white/90 font-bold" 
                  onClick={exportTicketAsImage}
                >
                  <Download className="w-4 h-4 mr-2" /> 保存图片
                </Button>
                <Button 
                  className="bg-white text-slate-950 font-bold h-12" 
                  onClick={() => setShowSuccessDialog(false)}
                >
                  我知道了
                </Button>
              </div>
              <p className="text-[10px] text-ink-secondary text-center">您可以截图保存此二维码，或在右侧预览区查看实时进度</p>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <main className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <header className="h-20 px-10 flex items-center justify-between border-bottom border-border-custom shrink-0">
          <h1 className="text-xl font-semibold tracking-tight">
            {activeTab === 'user' ? '创意服务预约系统' : '后台排务管理系统'}
          </h1>
          <div className="flex gap-6">
            <div className="text-[13px] text-ink-secondary">待处理 <span className="text-ink-primary font-semibold ml-1">{queue.filter(i => i.status === '待处理').length}</span></div>
            <div className="text-[13px] text-ink-secondary">进行中 <span className="text-ink-primary font-semibold ml-1">{queue.filter(i => i.status === '进行中').length}</span></div>
            <div className="text-[13px] text-ink-secondary">已完成 <span className="text-ink-primary font-semibold ml-1">{queue.filter(i => i.status === '已完成').length}</span></div>
          </div>
        </header>

        <div className="flex-1 grid grid-cols-[1fr_320px] overflow-hidden">
          {/* Left Content Area */}
          <div className="p-10 overflow-y-auto">
            <AnimatePresence mode="wait">
              {activeTab === "user" ? (
                <motion.div
                  key="user"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="max-w-2xl space-y-8"
                >
                  <div className="text-[11px] uppercase tracking-[0.1em] text-ink-secondary mb-6">新建业务预约</div>
                  
                  <Card className="bg-surface border-border-custom shadow-none p-8 space-y-8">
                    <form onSubmit={handleSubmit} className="space-y-6">
                      <div className="space-y-2">
                        <Label className="text-ink-secondary text-xs">服务类型</Label>
                        <Select value={formData.type} onValueChange={(v) => setFormData({ ...formData, type: v })}>
                          <SelectTrigger className="bg-bg border-border-custom h-12 text-white">
                            <SelectValue placeholder="选择服务类型" />
                          </SelectTrigger>
                          <SelectContent className="bg-surface border-border-custom text-ink-primary">
                            {SERVICE_TYPES.map(type => (
                              <SelectItem key={type} value={type} className="focus:bg-surface-accent focus:text-white">{type}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <Label className="text-ink-secondary text-xs">紧急程度</Label>
                        <div className="grid grid-cols-3 gap-3">
                          {URGENCY_LEVELS.map(level => (
                            <Button
                              key={level}
                              type="button"
                              variant="outline"
                              className={cn(
                                "h-11 border-border-custom transition-all",
                                formData.urgency === level ? "bg-white text-slate-950 border-white font-bold" : "bg-bg text-ink-secondary hover:text-white hover:bg-surface-accent"
                              )}
                              onClick={() => setFormData({ ...formData, urgency: level })}
                            >
                              {level}
                            </Button>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label className="text-ink-secondary text-xs">预期 Deadline</Label>
                        <Popover>
                          <PopoverTrigger 
                            render={
                              <Button
                                variant={"outline"}
                                className={cn(
                                  "w-full h-12 justify-start text-left font-normal bg-bg border-border-custom text-white",
                                  !formData.deadline && "text-ink-secondary"
                                )}
                              />
                            }
                          >
                            <CalendarIcon className="mr-2 h-4 w-4" />
                            {formData.deadline ? format(formData.deadline, "PPP") : <span>选择日期</span>}
                          </PopoverTrigger>
                          <PopoverContent className="w-auto p-0 bg-surface border-border-custom">
                            <Calendar
                              mode="single"
                              selected={formData.deadline}
                              onSelect={(d) => setFormData({ ...formData, deadline: d })}
                              initialFocus
                              className="bg-surface text-ink-primary"
                            />
                          </PopoverContent>
                        </Popover>
                      </div>

                      <Button type="submit" className="w-full h-12 bg-white hover:bg-white/90 text-slate-950 font-bold" disabled={loading}>
                        {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : "立即取号"}
                      </Button>
                    </form>
                  </Card>
                </motion.div>
              ) : (
                <motion.div
                  key="admin"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="space-y-6"
                >
                  <div className="text-[11px] uppercase tracking-[0.1em] text-ink-secondary mb-6">当前业务队列</div>
                  
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse">
                      <thead>
                        <tr className="border-b border-border-custom">
                          <th className="text-left text-[12px] text-ink-secondary font-normal pb-4">排号</th>
                          <th className="text-left text-[12px] text-ink-secondary font-normal pb-4">业务类型</th>
                          <th className="text-left text-[12px] text-ink-secondary font-normal pb-4">紧急程度</th>
                          <th className="text-left text-[12px] text-ink-secondary font-normal pb-4">截止日期</th>
                          <th className="text-left text-[12px] text-ink-secondary font-normal pb-4">当前进度</th>
                          <th className="text-right text-[12px] text-ink-secondary font-normal pb-4">操作</th>
                        </tr>
                      </thead>
                      <tbody>
                        {queue.length === 0 ? (
                          <tr>
                            <td colSpan={6} className="py-20 text-center text-ink-secondary text-sm">暂无业务数据</td>
                          </tr>
                        ) : (
                          queue.map((item) => (
                            <tr key={item.id} className="border-b border-border-custom group">
                              <td className="py-5 font-bold text-white">{item.queueNumber}</td>
                              <td className="py-5 text-sm">{item.type}</td>
                              <td className="py-5">{getUrgencyBadge(item.urgency)}</td>
                              <td className="py-5 text-sm text-ink-secondary">{item.deadline}</td>
                              <td className="py-5">
                                <div className="flex flex-col gap-1.5">
                                  <span className="text-xs text-ink-secondary">{item.progress}%</span>
                                  <div className="w-[100px] h-1 bg-surface-accent rounded-full overflow-hidden">
                                    <div className="h-full bg-accent transition-all duration-500" style={{ width: `${item.progress}%` }} />
                                  </div>
                                </div>
                              </td>
                              <td className="py-5 text-right">
                                <div className="flex justify-end gap-2">
                                  <Dialog>
                                    <DialogTrigger 
                                      render={
                                        <button className="w-7 h-7 rounded-md border border-border-custom flex items-center justify-center text-ink-secondary hover:text-white hover:bg-surface-accent transition-colors" />
                                      }
                                    >
                                      <ArrowRight className="w-3.5 h-3.5" />
                                    </DialogTrigger>
                                    <DialogContent className="bg-surface border-border-custom text-ink-primary">
                                      <DialogHeader>
                                        <DialogTitle>管理业务 - {item.queueNumber}</DialogTitle>
                                      </DialogHeader>
                                      <div className="py-6 space-y-8">
                                        <div className="space-y-4">
                                          <div className="flex justify-between items-center">
                                            <Label className="text-ink-secondary">修改紧急程度</Label>
                                            {adminEditState[item.id]?.urgency && adminEditState[item.id]?.urgency !== item.urgency && (
                                              <Button 
                                                size="xs" 
                                                className="h-6 bg-accent text-white text-[10px] px-2"
                                                onClick={() => updateUrgency(item.id, adminEditState[item.id]!.urgency!)}
                                              >
                                                确认修改
                                              </Button>
                                            )}
                                          </div>
                                          <div className="grid grid-cols-3 gap-2">
                                            {URGENCY_LEVELS.map(level => (
                                              <Button
                                                key={level}
                                                variant="outline"
                                                size="sm"
                                                className={cn(
                                                  "border-border-custom", 
                                                  (adminEditState[item.id]?.urgency || item.urgency) === level ? "bg-white text-slate-950 font-bold" : "bg-bg text-ink-secondary"
                                                )}
                                                onClick={() => setAdminEditState({
                                                  ...adminEditState,
                                                  [item.id]: { ...adminEditState[item.id], urgency: level }
                                                })}
                                              >
                                                {level}
                                              </Button>
                                            ))}
                                          </div>
                                        </div>
                                        <div className="space-y-4">
                                          <div className="flex justify-between items-center">
                                            <Label className="text-ink-secondary">修改截止日期</Label>
                                            {adminEditState[item.id]?.deadline && format(adminEditState[item.id]!.deadline!, 'yyyy-MM-dd') !== item.deadline && (
                                              <Button 
                                                size="xs" 
                                                className="h-6 bg-accent text-white text-[10px] px-2"
                                                onClick={() => updateDeadline(item.id, adminEditState[item.id]!.deadline!)}
                                              >
                                                确认修改
                                              </Button>
                                            )}
                                          </div>
                                          <Popover>
                                            <PopoverTrigger 
                                              render={
                                                <Button
                                                  variant={"outline"}
                                                  size="sm"
                                                  className="w-full justify-start text-left font-normal bg-bg border-border-custom text-white"
                                                />
                                              }
                                            >
                                              <CalendarIcon className="mr-2 h-3 w-3" />
                                              {adminEditState[item.id]?.deadline ? format(adminEditState[item.id]!.deadline!, 'yyyy-MM-dd') : item.deadline}
                                            </PopoverTrigger>
                                            <PopoverContent className="w-auto p-0 bg-surface border-border-custom">
                                              <Calendar
                                                mode="single"
                                                selected={adminEditState[item.id]?.deadline || new Date(item.deadline)}
                                                onSelect={(d) => d && setAdminEditState({
                                                  ...adminEditState,
                                                  [item.id]: { ...adminEditState[item.id], deadline: d }
                                                })}
                                                initialFocus
                                                className="bg-surface text-ink-primary"
                                              />
                                            </PopoverContent>
                                          </Popover>
                                        </div>
                                        <div className="space-y-4">
                                          <Label className="text-ink-secondary">状态更新</Label>
                                          <div className="grid grid-cols-2 gap-2">
                                            {['待处理', '进行中', '已完成', '已驳回'].map(s => (
                                              <Button
                                                key={s}
                                                variant="outline"
                                                size="sm"
                                                className={cn("border-border-custom", item.status === s ? "bg-white border-white text-slate-950 font-bold" : "bg-bg text-ink-secondary")}
                                                onClick={() => updateStatus(item.id, s)}
                                              >
                                                {s}
                                              </Button>
                                            ))}
                                          </div>
                                          {item.status === '已驳回' && (
                                            <div className="mt-4 space-y-2">
                                              <Label className="text-ink-secondary text-xs">驳回理由</Label>
                                              <div className="flex gap-2">
                                                <Input 
                                                  className="bg-bg border-border-custom text-white h-9 text-xs"
                                                  placeholder="输入驳回理由..."
                                                  value={rejectionInput[item.id] || item.rejectionReason || ""}
                                                  onChange={(e) => setRejectionInput({ ...rejectionInput, [item.id]: e.target.value })}
                                                />
                                                <Button 
                                                  size="sm" 
                                                  className="bg-white text-slate-950 font-bold h-9"
                                                  onClick={() => updateStatus(item.id, '已驳回')}
                                                >
                                                  更新理由
                                                </Button>
                                              </div>
                                            </div>
                                          )}
                                        </div>
                                        <div className="space-y-4">
                                          <div className="flex justify-between text-sm">
                                            <Label className="text-ink-secondary">处理进度</Label>
                                            <span className="font-mono text-accent">{item.progress}%</span>
                                          </div>
                                          <input 
                                            type="range" 
                                            className="w-full h-1 bg-bg rounded-lg appearance-none cursor-pointer accent-accent"
                                            value={item.progress}
                                            onChange={(e) => updateProgress(item.id, parseInt(e.target.value))}
                                          />
                                        </div>
                                        <div className="flex justify-end gap-2 pt-4 border-t border-border-custom">
                                          <Button variant="ghost" className="text-accent-priority hover:bg-accent-priority/10" onClick={() => deleteItem(item.id)}>
                                            <Trash2 className="w-4 h-4 mr-2" /> 删除记录
                                          </Button>
                                        </div>
                                      </div>
                                    </DialogContent>
                                  </Dialog>
                                </div>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Right Preview Panel */}
          <aside className="bg-surface border-l border-border-custom p-10 flex flex-col items-center shrink-0">
            <div className="text-[11px] uppercase tracking-[0.1em] text-ink-secondary mb-10 w-full text-center">客户端实时视图</div>
            
            <div className="w-[260px] h-[520px] bg-black rounded-[36px] border-[6px] border-[#222] p-6 relative shadow-2xl">
              {/* Notch */}
              <div className="absolute top-2.5 left-1/2 -translate-x-1/2 w-[60px] h-[18px] bg-black rounded-full z-10" />
              
              <div className="bg-bg h-full rounded-xl p-5 flex flex-col items-center overflow-hidden">
                {myTicket || viewingTicketData ? (
                  <div className="w-full flex flex-col items-center animate-in fade-in slide-in-from-bottom-4 duration-500">
                    <p className="text-[11px] text-accent font-medium mt-2">已预约成功</p>
                    
                    <div className="w-36 h-36 bg-white p-2 rounded-lg my-6 shadow-lg shadow-black/20">
                      <QRCodeSVG 
                        value={`${window.location.origin}?ticket=${(myTicket || viewingTicketData)?.id}`} 
                        size={128}
                        level="H"
                      />
                    </div>

                    <div className="text-3xl font-bold mb-1">{(myTicket || viewingTicketData)?.queueNumber}</div>
                    
                    <div className="text-center space-y-4 w-full">
                      <div className="space-y-1">
                        <p className="font-semibold text-white text-sm">{(myTicket || viewingTicketData)?.type}</p>
                        {(myTicket || viewingTicketData)?.status === '待处理' && (
                          <p className="text-[11px] text-ink-secondary">您前面还有 <span className="text-accent-urgent font-bold">{(myTicket || viewingTicketData)?.position}</span> 个任务</p>
                        )}
                      </div>

                      <div className="w-full border-t border-border-custom pt-6 mt-6">
                        <div className="flex justify-between text-[10px] mb-2">
                          <span className="text-ink-secondary">当前进度: {(myTicket || viewingTicketData)?.status}</span>
                          <span className="text-white font-bold">{(myTicket || viewingTicketData)?.progress}%</span>
                        </div>
                        {(myTicket || viewingTicketData)?.status === '已驳回' && (myTicket || viewingTicketData)?.rejectionReason && (
                          <div className="mb-4 p-3 bg-accent-priority/10 rounded-lg border border-accent-priority/20">
                            <div className="text-[9px] text-accent-priority uppercase font-bold mb-1">驳回理由</div>
                            <div className="text-[11px] text-white">{(myTicket || viewingTicketData)?.rejectionReason}</div>
                          </div>
                        )}
                        <div className="w-full h-1 bg-surface-accent rounded-full overflow-hidden">
                          <div className="h-full bg-accent transition-all duration-1000" style={{ width: `${(myTicket || viewingTicketData)?.progress}%` }} />
                        </div>
                        <p className="mt-4 text-[9px] text-ink-secondary opacity-50">扫码或刷新可查看实时进度</p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="h-full flex flex-col items-center justify-center text-center space-y-4 opacity-30">
                    <QrCode className="w-12 h-12" />
                    <p className="text-xs">暂无活跃预约</p>
                  </div>
                )}
              </div>
            </div>

            {myTicket && !viewingTicketId && (
              <Button 
                variant="ghost" 
                size="sm" 
                className="mt-6 text-xs text-ink-secondary hover:text-white"
                onClick={() => setViewingTicketId(myTicket.id)}
              >
                模拟扫码查看实时更新
              </Button>
            )}
          </aside>
        </div>
      </main>
    </div>
  );
}
