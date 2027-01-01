import { async_savePartialAppConfig, AppConfig, DEFAULT_PROJECT_SIDEBAR_WIDTH, MIN_PROJECT_SIDEBAR_WIDTH, MAX_PROJECT_SIDEBAR_WIDTH } from '@/lib/appConfigDb';
import { PageViewType } from '@/types/types';
import { create } from 'zustand';

type OtherConfigs = {
	currentPage: PageViewType;
	currentProject: string | null;
	sidebarCollapsed: boolean;
	projectSidebarWidth: number;
	setOtherConfigs: (config: AppConfig, save?: boolean) => void;
	setCurrentPage: (page: PageViewType, save?: boolean) => void;
	setCurrentProject: (proj: string | null, save?: boolean) => void;
	setSidebarCollapsed: (v: boolean, save?: boolean) => void;
	setProjectSidebarWidth: (width: number, save?: boolean) => void;
};

function validProjectSidebarWidth(width: number): number {
	if (!Number.isFinite(width)) return DEFAULT_PROJECT_SIDEBAR_WIDTH;
	return Math.max(MIN_PROJECT_SIDEBAR_WIDTH, Math.min(MAX_PROJECT_SIDEBAR_WIDTH, Math.round(width)));
}

export const useOtherConfigs = create<OtherConfigs>((set) => ({
	currentPage: "This Week",
	currentProject: null,
	sidebarCollapsed: true,
	projectSidebarWidth: DEFAULT_PROJECT_SIDEBAR_WIDTH,
	setOtherConfigs: (config: AppConfig, save?: boolean) => {
		const projectSidebarWidth = validProjectSidebarWidth(config.projectSidebarWidth);
		set({ currentPage: config.currentPage, currentProject: config.currentProject, sidebarCollapsed: config.sidebarCollapsed, projectSidebarWidth });
		if (save) async_savePartialAppConfig({ currentPage: config.currentPage, currentProject: config.currentProject, sidebarCollapsed: config.sidebarCollapsed, projectSidebarWidth });
	},
	setCurrentPage: (page, save = true) => {
		set({ currentPage: page });
		if (save) async_savePartialAppConfig({ currentPage: page });
	},
	setCurrentProject: (proj, save = true) => {
		set({ currentProject: proj });
		if (save) async_savePartialAppConfig({ currentProject: proj });
	},
	setSidebarCollapsed: (v, save = true) => {
		set({ sidebarCollapsed: v });
		if (save) async_savePartialAppConfig({ sidebarCollapsed: v });
	},
	setProjectSidebarWidth: (width, save = true) => {
		const projectSidebarWidth = validProjectSidebarWidth(width);
		set({ projectSidebarWidth });
		if (save) async_savePartialAppConfig({ projectSidebarWidth });
	},
}));



