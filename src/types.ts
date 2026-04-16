export interface QueueItem {
  id: string;
  type: string;
  urgency: '日常' | '紧急' | '加急';
  deadline: string;
  status: '待处理' | '进行中' | '已完成' | '已驳回';
  progress: number;
  queueNumber: string;
  createdAt: number;
  position?: number;
  rejectionReason?: string;
}

export const SERVICE_TYPES = [
  "制作信号通路图",
  "排版md文章",
  "制作结构渲染图",
  "实物照片拍摄",
  "公众号排版",
  "产品图片制作",
  "修改图片",
  "修改文章排版",
  "设计礼品",
  "设计实验室工具",
  "自动化工具开发",
  "其他"
];

export const URGENCY_LEVELS = ["日常", "紧急", "加急"] as const;
