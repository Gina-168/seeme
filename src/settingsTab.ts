import { App, Notice, PluginSettingTab, Setting, TextComponent } from 'obsidian';
import SeeMePlugin from './main';
import { DEFAULT_SETTINGS, type TaskCategoryColorKey, type TaskViewMode, type TaskWeekStart } from './types';
import {
	DEFAULT_TASK_CATEGORY_COLORS,
	TASK_CATEGORY_COLOR_OPTIONS,
	mergeTaskCategoryColors,
	normalizeHexColor,
} from './utils/taskCategoryColors';
import { normalizeHabitFolder } from './utils/habitPaths';
import { notifyHabitRecordsLoaded } from './utils/habitRecords';
import { normalizeTrailingSlashFolder } from './utils/vaultFolders';
import { HabitManagementModal } from './views/habitManagementModal';
import { VaultFolderPickerModal } from './settings/VaultFolderPickerModal';
import { VaultFolderSuggest } from './settings/VaultFolderSuggest';

export class SettingsTab extends PluginSettingTab {
  plugin: SeeMePlugin;

  constructor(app: App, plugin: SeeMePlugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display(): void {
    const { containerEl } = this;
    containerEl.empty();
    containerEl.createEl('h2', { text: 'SeeMe 设置' });

    containerEl.createEl('p', {
      text: '配置数据路径以及视图。',
      cls: 'setting-item-description',
    });

    new Setting(containerEl)
      .setName('习惯管理')
      .setDesc('添加、编辑或删除习惯定义')
      .addButton((button) =>
        button
          .setButtonText('管理')
          .onClick(() => new HabitManagementModal(this.plugin, () => this.display()).open()),
      );

    new Setting(containerEl)
      .setName('默认热力图视图')
      .addDropdown((dropdown) =>
        dropdown
          .addOption('month', '月视图')
          .addOption('year', '年视图')
          .setValue(this.plugin.settings.defaultHeatmapView)
          .onChange(async (value) => {
            this.plugin.settings.defaultHeatmapView = value as 'month' | 'year';
            await this.plugin.saveSettings();
          }),
      );

    new Setting(containerEl)
      .setName('默认任务视图')
      .addDropdown((dropdown) =>
        dropdown
          .addOption('table', '表格')
          .addOption('kanban', '看板')
          .addOption('week', '周历')
          .addOption('month', '月历')
          .setValue(this.plugin.settings.defaultTaskView)
          .onChange(async (value) => {
            this.plugin.settings.defaultTaskView = value as TaskViewMode;
            await this.plugin.saveSettings();
          }),
      );

    new Setting(containerEl)
      .setName('任务周起始日')
      .setDesc('任务周历与月历的一周从周一开始，或从周日开始')
      .addDropdown((dropdown) =>
        dropdown
          .addOption('monday', '周一')
          .addOption('sunday', '周日')
          .setValue(this.plugin.settings.taskWeekStart)
          .onChange(async (value) => {
            this.plugin.settings.taskWeekStart = value as TaskWeekStart;
            await this.plugin.saveSettings();
          }),
      );

    this.addFolderPathSetting({
      name: '习惯数据文件夹',
      desc: '自动读取该文件夹下的 habit-data.json；修改路径或浏览选择后会立即加载打卡数据',
      placeholder: 'habit-data/',
      value: this.plugin.settings.habitFolderPath,
      normalize: normalizeHabitFolder,
      onSave: async (value) => {
        this.plugin.settings.habitFolderPath = value;
        await this.plugin.saveSettings();
      },
      afterApply: () => notifyHabitRecordsLoaded(this.plugin),
    });

    this.addFolderPathSetting({
      name: '任务文件夹',
      desc: '每任务一篇 Markdown；输入时可匹配库内文件夹，或点「浏览」选择',
      placeholder: 'tasks/',
      value: this.plugin.settings.taskFolderPath,
      normalize: normalizeTrailingSlashFolder,
      onSave: async (value) => {
        this.plugin.settings.taskFolderPath = value;
        await this.plugin.saveSettings();
      },
    });

    this.addFolderPathSetting({
      name: '记账文件夹',
      desc: '每笔记账一篇 Markdown；输入时可匹配库内文件夹，或点「浏览」选择',
      placeholder: 'finance/',
      value: this.plugin.settings.financeFolderPath,
      normalize: normalizeTrailingSlashFolder,
      onSave: async (value) => {
        this.plugin.settings.financeFolderPath = value;
        await this.plugin.saveSettings();
      },
    });

    this.renderTaskCategoryColors(containerEl);

    containerEl.createEl('h3', { text: '侧栏布局' });

    new Setting(containerEl)
      .setName('侧栏上区高度比例')
      .setDesc('主侧栏上半区与下半区的高度划分比例')
      .addButton((button) =>
        button.setButtonText('重置').onClick(async () => {
          this.plugin.settings.sideTopRatio = DEFAULT_SETTINGS.sideTopRatio;
          await this.plugin.saveSettings();
          new Notice('侧栏高度已恢复默认');
        }),
      );
  }

  private addFolderPathSetting(options: {
    name: string;
    desc: string;
    placeholder?: string;
    value: string;
    normalize: (value: string) => string;
    onSave: (value: string) => Promise<void>;
    afterApply?: () => void | Promise<void>;
  }): void {
    const setting = new Setting(this.containerEl)
      .setName(options.name)
      .setDesc(options.desc);

    let textComponent: TextComponent | null = null;

    setting.addText((text) => {
      textComponent = text;
      text.setPlaceholder(options.placeholder ?? '').setValue(options.value);

      const applyValue = async (raw: string, announce = false) => {
        const normalized = options.normalize(raw);
        text.setValue(normalized);
        await options.onSave(normalized);
        if (announce && options.afterApply) await options.afterApply();
      };

      new VaultFolderSuggest(this.app, text.inputEl, (path) => {
        void applyValue(path, true);
      });

      let debounceTimer: ReturnType<typeof setTimeout> | undefined;
      text.onChange((value) => {
        if (debounceTimer) clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => void applyValue(value, false), 400);
      });

      text.inputEl.addEventListener('blur', () => {
        if (debounceTimer) clearTimeout(debounceTimer);
        void applyValue(text.getValue(), true);
      });
    });

    setting.addButton((button) =>
      button.setButtonText('浏览').onClick(() => {
        new VaultFolderPickerModal(this.app, (path) => {
          if (!textComponent) return;
          const normalized = options.normalize(path);
          textComponent.setValue(normalized);
          void options.onSave(normalized);
          if (options.afterApply) void options.afterApply();
        }).open();
      }),
    );
  }

  private renderTaskCategoryColors(containerEl: HTMLElement): void {
    containerEl.createEl('h3', { text: '任务背景配色' });
    containerEl.createEl('p', {
      text: '按任务分类设置周历、月历中任务条的背景色与文字色（夏日柔和系列为默认）。',
      cls: 'setting-item-description',
    });

    new Setting(containerEl)
      .setName('恢复默认配色')
      .setDesc('将所有分类重置为插件内置的夏日柔和配色')
      .addButton((button) =>
        button.setButtonText('重置').onClick(async () => {
          this.plugin.settings.taskCategoryColors = mergeTaskCategoryColors();
          await this.plugin.saveSettings();
          new Notice('任务配色已恢复默认');
          this.display();
        }),
      );

    for (const { key, label } of TASK_CATEGORY_COLOR_OPTIONS) {
      this.renderCategoryColorRow(containerEl, key, label);
    }
  }

  private renderCategoryColorRow(
    containerEl: HTMLElement,
    key: TaskCategoryColorKey,
    label: string,
  ): void {
    const defaults = DEFAULT_TASK_CATEGORY_COLORS[key];
    const entry = this.plugin.settings.taskCategoryColors[key];

    new Setting(containerEl)
      .setName(label)
      .setDesc('背景色 · 文字色')
      .addColorPicker((picker) => {
        picker
          .setValue(normalizeHexColor(entry.background, defaults.background))
          .onChange(async (value) => {
            entry.background = value;
            await this.plugin.saveSettings();
          });
      })
      .addColorPicker((picker) => {
        picker
          .setValue(normalizeHexColor(entry.color, defaults.color))
          .onChange(async (value) => {
            entry.color = value;
            await this.plugin.saveSettings();
          });
      });
  }
}
