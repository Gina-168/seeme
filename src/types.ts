export type HeatmapViewType = 'month' | 'year';
export type HabitType = 'boolean' | 'numeric';
export type TaskStatus = 'todo' | 'in-progress' | 'done' | 'cancelled';
export type TaskPriority = 'low' | 'medium' | 'high';
export type TaskCategory = '生活' | '休闲' | '健康' | '学习' | '工作';
export type TaskViewMode = 'table' | 'kanban' | 'week' | 'month';
export type TaskWeekStart = 'monday' | 'sunday';
export type FinanceType = 'income' | 'expense';
export type TaskFilter = 'all' | 'today' | 'week' | 'completed' | 'incomplete';
export interface TaskCategoryColorEntry {
  background: string;
  color: string;
}

export type TaskCategoryColorKey = TaskCategory | 'default';

export type TaskCategoryColorSettings = Record<TaskCategoryColorKey, TaskCategoryColorEntry>;

export interface PluginSettings {
  habits: HabitDefinition[];
  defaultHeatmapView: HeatmapViewType;
  /** 习惯打卡 JSON 所在文件夹，数据文件固定为 habit-data.json */
  habitFolderPath: string;
  /** 任务 Markdown 文件夹，默认 tasks/ */
  taskFolderPath: string;
  financeFolderPath: string;
  /** 侧边栏：习惯区高度比例 0.2–0.85 */
  sideTopRatio: number;
  /** 任务面板默认视图 */
  defaultTaskView: TaskViewMode;
  /** 任务周历、月历的一周起始日 */
  taskWeekStart: TaskWeekStart;
  /** 任务分类背景/文字色（周历、月历任务条） */
  taskCategoryColors: TaskCategoryColorSettings;
}

export const DEFAULT_SETTINGS: PluginSettings = {
  habits: [],
  defaultHeatmapView: 'month',
  habitFolderPath: 'habit-data/',
  taskFolderPath: 'tasks/',
  financeFolderPath: 'finance/',
  sideTopRatio: 0.58,
  defaultTaskView: 'table',
  taskWeekStart: 'monday',
  taskCategoryColors: {
    default: { background: '#F4EFE6', color: '#6E6760' },
    生活: { background: '#FFE9D4', color: '#8F5E42' },
    休闲: { background: '#DDF2FC', color: '#3D6878' },
    健康: { background: '#D5F3E6', color: '#3D7358' },
    学习: { background: '#EAE4F9', color: '#5E5085' },
    工作: { background: '#F9F0D6', color: '#756942' },
  },
};

export interface HabitDefinition {
  name: string;
  type: HabitType;
  defaultValue?: number;
  targetValue?: number;
  unit?: string;
}

export interface HabitRecord {
  date: string;
  habitName: string;
  value: boolean | number;
  unit?: string;
}

export interface FinanceRecord {
  id: string;
  date: string;
  type: FinanceType;
  category: string;
  amount: number;
  note?: string;
  created?: string;
  updated?: string;
}

export interface TaskRecord {
  /** 任务 ID */
  id: string;
  title: string;
  status: TaskStatus;
  /** 开始日期 YYYY-MM-DD */
  start?: string;
  /** 开始时间 HH:mm */
  startTime?: string;
  /** 结束日期 YYYY-MM-DD */
  end?: string;
  /** 结束时间 HH:mm */
  endTime?: string;
  /** @deprecated 读取时作为 end 的别名 */
  due?: string;
  priority?: TaskPriority;
  category?: TaskCategory;
  tags?: string[];
  parent?: string;
  filePath?: string;
  description?: string;
  created?: string;
  updated?: string;
}

/** 新建任务弹窗的预填字段（周历拖选时段、月历双击日期等） */
export interface TaskCreateDefaults {
  start?: string;
  end?: string;
  startTime?: string;
  endTime?: string;
  allDay?: boolean;
}
