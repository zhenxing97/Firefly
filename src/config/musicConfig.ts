import type { MusicPlayerConfig } from "../types/musicConfig";

// 音乐播放器配置
export const musicPlayerConfig: MusicPlayerConfig = {
	// 是否在导航栏显示音乐播放器入口
	// outchain 模式下导航栏浮层是加宽的 iframe 面板，可正常使用
	showInNavbar: true,

	// 是否在侧边栏显示音乐播放器组件
	showInSidebar: true,

	// 使用方式："meting" 用 Meting API，"local" 用本地音乐列表，"outchain" 用网易云官方外链播放器
	// 当前采用 outchain：音频在网易云侧播放，本站不存储任何音频文件
	mode: "outchain",

	// 默认音量 (0-1)（outchain 模式由网易云播放器自行控制，此项不生效）
	volume: 0.7,

	// 播放模式：'list'=列表循环, 'one'=单曲循环, 'random'=随机播放（outchain 模式不生效）
	playMode: "list",

	// 是否显启用歌词（outchain 模式不生效）
	showLyrics: false,

	// 是否启用底部悬浮歌词（outchain 模式不生效）
	showFloatingLyrics: false,

	// 网易云官方外链播放器配置
	// type：0=歌单 1=专辑 2=单曲（取自官方 player 脚本的类型映射）
	// 当前用 type=1 播整张《向渊行 OST》，30 首连放，相当于一个歌单
	outchain: {
		// 1 = 专辑播放器（带曲目列表）
		type: 1,
		// 389263178 — 《向渊行 OST》，厂牌：铁痕电台-MSR，共 30 首
		id: "389263178",
		// 专辑/歌单播放器建议 430；单曲用 86
		height: 430,
		// 浏览器普遍拦截有声自动播放，保持 0，让访客自己点播放
		auto: 0,
		showCredit: true,
	},

	// Meting API 配置（mode 为 'meting' 时使用）
	// 备注：2026-12 实测 api.i-meto.com 能返回曲目元数据，但音频地址返回 401/404；
	// 其余公共实例不支持 type=album，故暂不使用该模式
	meting: {
		// Meting API 地址
		// 默认使用官方 API，也可以使用自定义 API
		api: "https://api.i-meto.com/meting/api?server=:server&type=:type&id=:id&r=:r",
		// 音乐平台：netease=网易云音乐, tencent=QQ音乐, kugou=酷狗音乐, xiami=虾米音乐, baidu=百度音乐
		server: "netease",
		// 类型：song=单曲, playlist=歌单, album=专辑, search=搜索, artist=艺术家
		type: "album",
		// 歌单/专辑/单曲 ID 或搜索关键词
		id: "389263178",
		// 认证 token（可选）
		auth: "",
		// 备用 API 配置（当主 API 失败时使用）
		fallbackApis: [
			"https://api.injahow.cn/meting/?server=:server&type=:type&id=:id",
			"https://api.moeyao.cn/meting/?server=:server&type=:type&id=:id",
		],
	},

	// 本地音乐配置（当 mode 为 'local' 时使用）
	// 注意：音频著作权归权利人所有，未获授权不建议自行托管 mp3。
	// 原配置自托管的《使一颗心免于哀伤》已移除（版权属 HOYO-MiX / 知更鸟）。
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
