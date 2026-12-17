import type { MusicPlayerConfig } from "../types/musicConfig";

// 音乐播放器配置
export const musicPlayerConfig: MusicPlayerConfig = {
	showInNavbar: false,
	showInSidebar: false,
	mode: "local",
	volume: 0.7,
	playMode: "list",
	showLyrics: false,
	showFloatingLyrics: false,
	local: {
		playlist: [
			// 示例格式：
			// {
			// 	name: "曲名",
			// 	artist: "艺人",
			// 	url: "/assets/music/xxx.mp3",
			// 	cover: "/assets/music/cover/xxx.webp",
			// 	lrc: "",
			// },
		],
	},
};
