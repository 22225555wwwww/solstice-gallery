/**
 * THE BACKROOMS // 42-PLATE FIRST-PERSON EXPLORATION GRAPH & WIKIDOT CANON DATA
 * Zero hand-holding spoilers. Pure diegetic clues, cross-level ciphers,
 * 365nm UV forensic markings, and 60s-unlockable cryptic M.E.G. shortwave hints.
 */
(function (global) {
  'use strict';

  const SCARES = {
    smiler: {
      id: 'smiler',
      entityName: 'Entity 3 · 笑魇（Smiler）',
      audioVariant: 'smiler',
      frames: ['assets/scare_smiler_1.jpg', 'assets/scare_smiler_2.jpg', 'assets/scare_smiler_3.jpg'],
      durations: [130, 120, 680],
    },
    lurker: {
      id: 'lurker',
      entityName: '暗影伏击实体（Shadow Entity）',
      audioVariant: 'lurker',
      frames: ['assets/scare_lurker_1.jpg', 'assets/scare_lurker_2.jpg', 'assets/scare_lurker_3.jpg'],
      durations: [140, 110, 680],
    },
    window: {
      id: 'window',
      entityName: 'Entity 2 · 窗户（The Windows）',
      audioVariant: 'window',
      frames: ['assets/scare_window_1.jpg', 'assets/scare_window_2.jpg', 'assets/scare_window_3.jpg'],
      durations: [160, 120, 720],
    },
    pipe: {
      id: 'pipe',
      entityName: 'Level 2 管道暗影潜行者',
      audioVariant: 'pipe',
      frames: ['assets/scare_pipe_1.jpg', 'assets/scare_pipe_2.jpg'],
      durations: [155, 700],
    },
    the_end: {
      id: 'the_end',
      entityName: '「终末」伪现实崩坏异常',
      audioVariant: 'glitch',
      frames: ['assets/scare_end_1.jpg', 'assets/scare_end_2.jpg', 'assets/scare_end_3.jpg'],
      durations: [150, 130, 720],
    },
  };

  const SCENES = {
    /* ==================== ACT 0: THE FRONTROOMS ==================== */
    entry_atrium: {
      id: 'entry_atrium',
      zone: 'frontrooms',
      mode: 'sanctuary',
      title: 'SOLSTICE · 入口主厅',
      tabTitle: 'SOLSTICE // 空间建筑数字展廊',
      faviconTone: 'gallery',
      meta: 'FRONTROOMS · 21.4°C',
      image: 'assets/entry_atrium.jpg',
      beamRadius: 210,
      preload: ['assets/entry_frontrooms.jpg', 'assets/reveal_entry_frontrooms.jpg'],
      hotspots: [
        { id: 'bench', x: 38, y: 80, r: 95, label: '石材长椅', kind: 'inspect' },
        { id: 'to_corridor04', x: 66, y: 60, r: 125, label: '步入 04 号展廊', kind: 'move' },
      ],
    },

    entry: {
      id: 'entry',
      zone: 'frontrooms',
      mode: 'sanctuary',
      title: 'SOLSTICE · 04 号展廊',
      tabTitle: 'SOLSTICE · 04 号展廊',
      faviconTone: 'gallery',
      meta: 'FRONTROOMS · 墙缝读数漂移',
      image: 'assets/entry_frontrooms.jpg',
      revealImage: 'assets/reveal_entry_frontrooms.jpg',
      beamRadius: 195,
      backTo: 'entry_atrium',
      backLabel: '退回入口主厅',
      preload: ['assets/level0_lobby.jpg', 'assets/reveal_level0_lobby.jpg'],
      hotspots: [
        { id: 'gallery_end', x: 24, y: 49, r: 100, label: '展廊深处', kind: 'inspect' },
        {
          id: 'wall_seam',
          x: 68,
          y: 49,
          r: 105,
          label: '混凝土异常接缝',
          kind: 'noclip',
          holdMs: 1450,
          alignLeft: true,
        },
      ],
    },

    /* ==================== ACT 1: LEVEL 0 & MANILA ROOM ==================== */
    level0: {
      id: 'level0',
      zone: 'level0',
      mode: 'horror',
      flicker: true,
      title: 'Level 0 · 教学关卡',
      tabTitle: '不要往回看',
      faviconTone: 'yellow',
      meta: 'CLASS 1 · 60Hz 荧光嗡鸣',
      image: 'assets/level0_lobby.jpg',
      revealImage: 'assets/reveal_level0_lobby.jpg',
      beamRadius: 235,
      preload: [
        'assets/l0_corridor_deep.jpg',
        'assets/level1_warehouse.jpg',
        'assets/reveal_level1_warehouse.jpg',
        'assets/scare_lurker_1.jpg',
        'assets/scare_lurker_2.jpg',
        'assets/scare_lurker_3.jpg',
      ],
      hotspots: [
        { id: 'sticky_note', x: 28, y: 44, r: 85, label: '发黄便利贴', kind: 'inspect' },
        { id: 'pillar_scratches', x: 28, y: 59, r: 85, label: '柱面炭笔划痕', kind: 'inspect' },
        { id: 'hallway_deep', x: 41, y: 50, r: 105, label: '前方门廊', kind: 'move' },
        {
          id: 'dark_wall_noclip',
          x: 84,
          y: 45,
          r: 115,
          label: '颜色下陷的暗墙',
          kind: 'noclip',
          holdMs: 1450,
          alignLeft: true,
        },
      ],
    },

    l0_deep: {
      id: 'l0_deep',
      zone: 'level0',
      mode: 'horror',
      flicker: true,
      title: 'Level 0 · 迷宫深处',
      tabTitle: '你刚才经过这里吗？',
      faviconTone: 'yellow',
      meta: 'NON-EUCLIDEAN · SECTOR #001',
      image: 'assets/l0_corridor_deep.jpg',
      beamRadius: 225,
      backTo: 'level0',
      backLabel: '折返主大厅',
      preload: ['assets/l0_deadend_ambush.jpg', 'assets/manila_room.jpg'],
      hotspots: [
        { id: 'left_dark_hall', x: 22, y: 52, r: 110, label: '左侧漆黑暗廊', kind: 'danger' },
        { id: 'blistered_wall', x: 54, y: 48, r: 100, label: '受潮起泡墙面', kind: 'inspect' },
        { id: 'manila_door', x: 82, y: 50, r: 105, label: '素色门框', kind: 'move', alignLeft: true },
      ],
    },

    l0_deadend: {
      id: 'l0_deadend',
      zone: 'level0',
      mode: 'horror',
      flicker: true,
      title: 'Level 0 · 死胡同暗角',
      tabTitle: '它就在墙纸后面',
      faviconTone: 'danger',
      meta: '荧光灯烧毁 · 空气凝滞',
      image: 'assets/l0_deadend_ambush.jpg',
      beamRadius: 205,
      backTo: 'l0_deep',
      backLabel: '后退离开',
      preload: ['assets/scare_lurker_1.jpg', 'assets/scare_lurker_2.jpg', 'assets/scare_lurker_3.jpg'],
      hotspots: [
        { id: 'torn_slit_trap', x: 56, y: 48, r: 120, label: '裂开的黑色缝隙', kind: 'danger' },
        { id: 'puddle_inspect', x: 56, y: 78, r: 95, label: '地面积水倒影', kind: 'inspect' },
      ],
    },

    manila: {
      id: 'manila',
      zone: 'manila',
      mode: 'dim',
      title: '马尼拉房间',
      tabTitle: '马尼拉房间 // 孤立效应暂停',
      faviconTone: 'yellow',
      meta: 'THE MANILA ROOM · 静默死胡同',
      image: 'assets/manila_room.jpg',
      beamRadius: 250,
      preload: ['assets/l0_manila_desk_macro.jpg', 'assets/level0_lobby.jpg'],
      hotspots: [
        { id: 'exit_manila', x: 20, y: 50, r: 115, label: '返回 Level 0 主厅', kind: 'move' },
        { id: 'inspect_desk', x: 65, y: 61, r: 125, label: '木桌上的档案', kind: 'move', alignLeft: true },
      ],
    },

    manila_desk: {
      id: 'manila_desk',
      zone: 'manila',
      mode: 'dim',
      title: '马尼拉房间 · M.E.G. 案头',
      tabTitle: 'M.E.G. 勘探活页本',
      faviconTone: 'yellow',
      meta: 'FIELD MANUAL · FRAGMENT I',
      image: 'assets/l0_manila_desk_macro.jpg',
      beamRadius: 260,
      backTo: 'manila',
      backLabel: '离开桌面',
      preload: ['assets/manila_room.jpg'],
      hotspots: [
        { id: 'read_binder', x: 48, y: 50, r: 150, label: '翻阅 M.E.G. 活页手册', kind: 'inspect' },
        { id: 'brass_compass', x: 89, y: 74, r: 95, label: '失灵的黄铜罗盘', kind: 'inspect', alignLeft: true },
      ],
    },

    /* ==================== ACT 2: LEVEL 1 HABITABLE ZONE ==================== */
    level1: {
      id: 'level1',
      zone: 'level1',
      mode: 'horror',
      hasBlackout: true,
      title: 'Level 1 · 宜居地带',
      tabTitle: '灯快熄了',
      faviconTone: 'slate',
      meta: 'CLASS 1 · 供电电压不稳',
      image: 'assets/level1_warehouse.jpg',
      revealImage: 'assets/reveal_level1_warehouse.jpg',
      beamRadius: 230,
      preload: [
        'assets/l1_crates_macro.jpg',
        'assets/l1_to_l2_transition.jpg',
        'assets/l1_hub_junction.jpg',
        'assets/scare_smiler_1.jpg',
        'assets/scare_smiler_2.jpg',
        'assets/scare_smiler_3.jpg',
      ],
      hotspots: [
        { id: 'hub_corridor', x: 15, y: 49, r: 105, label: '左侧入口分岔廊', kind: 'move' },
        { id: 'crates_closeup', x: 26, y: 77, r: 120, label: '随机补给箱', kind: 'move' },
        { id: 'shadow_eyes_trap', x: 30.5, y: 50, r: 78, label: '暗处反光点', kind: 'danger' },
        { id: 'pillar_chalk', x: 49, y: 44, r: 105, label: '中央混凝土柱面', kind: 'inspect' },
        { id: 'to_l1_l2', x: 82, y: 54, r: 115, label: '右侧延伸走廊', kind: 'move', alignLeft: true },
      ],
    },

    l1_crates: {
      id: 'l1_crates',
      zone: 'level1',
      mode: 'horror',
      title: 'Level 1 · 随机补给箱',
      tabTitle: '补给箱会在视线外消失',
      faviconTone: 'slate',
      meta: 'OBJECT 1 · SUPPLY CRATES',
      image: 'assets/l1_crates_macro.jpg',
      beamRadius: 245,
      backTo: 'level1',
      backLabel: '返回仓库大厅',
      preload: ['assets/scare_lurker_1.jpg', 'assets/scare_lurker_2.jpg', 'assets/scare_lurker_3.jpg'],
      hotspots: [
        { id: 'take_supplies', x: 33, y: 48, r: 145, label: '塑料补给箱', kind: 'inspect' },
        { id: 'cursed_box', x: 69, y: 52, r: 135, label: '潮湿旧纸箱', kind: 'danger', alignLeft: true },
      ],
    },

    l1_fork: {
      id: 'l1_fork',
      zone: 'level1',
      mode: 'horror',
      title: 'Level 1 · 入口分岔廊',
      tabTitle: '分岔在重复',
      faviconTone: 'slate',
      meta: 'HUB SEQUENCE · SPATIAL DIVERGENCE',
      image: 'assets/l1_hub_junction.jpg',
      beamRadius: 235,
      backTo: 'level1',
      backLabel: '退回仓库大厅',
      preload: ['assets/l1_hub_doors_ab.jpg'],
      hotspots: [
        { id: 'fork_left', x: 25, y: 54, r: 130, label: '左侧暗廊 (L)', kind: 'move' },
        { id: 'fork_center_doubleback', x: 50, y: 50, r: 110, label: '直廊穿门并折返', kind: 'inspect' },
        { id: 'fork_right', x: 75, y: 54, r: 130, label: '右侧雾廊 (R)', kind: 'move', alignLeft: true },
      ],
    },

    l1_doors: {
      id: 'l1_doors',
      zone: 'level1',
      mode: 'horror',
      title: 'Level 1 · 双门静室',
      tabTitle: '两扇一模一样的门',
      faviconTone: 'slate',
      meta: 'IDENTICAL CHAMBER · A / B',
      image: 'assets/l1_hub_doors_ab.jpg',
      beamRadius: 245,
      backTo: 'level1',
      backLabel: '退回仓库大厅',
      preload: ['assets/the_hub.jpg'],
      hotspots: [
        { id: 'door_a', x: 38, y: 56, r: 115, label: '铁门 A', kind: 'move' },
        { id: 'door_b', x: 62, y: 56, r: 115, label: '铁门 B', kind: 'move', alignLeft: true },
      ],
    },

    l1_to_l2: {
      id: 'l1_to_l2',
      zone: 'level1',
      mode: 'horror',
      title: '延伸维护廊道 · 过渡区',
      tabTitle: '空气开始发烫了',
      faviconTone: 'amber',
      meta: 'TRANSITION · LEVEL 1 → LEVEL 2',
      image: 'assets/l1_to_l2_transition.jpg',
      beamRadius: 235,
      backTo: 'level1',
      backLabel: '退回 Level 1 仓库',
      preload: ['assets/level2_pipes.jpg', 'assets/reveal_level2_pipes.jpg'],
      hotspots: [
        { id: 'pipes_preview', x: 25, y: 54, r: 110, label: '渗油锈蚀铁管', kind: 'inspect' },
        { id: 'enter_level2', x: 50, y: 52, r: 120, label: '继续深入管道廊道', kind: 'move' },
      ],
    },

    /* ==================== ACT 3: LEVEL 2 PIPE DREAMS ==================== */
    level2: {
      id: 'level2',
      zone: 'level2',
      mode: 'horror',
      title: 'Level 2 · 管道噩梦',
      tabTitle: '管壁滚烫',
      faviconTone: 'amber',
      meta: 'CLASS 2 · 高温蒸汽泄漏',
      image: 'assets/level2_pipes.jpg',
      revealImage: 'assets/reveal_level2_pipes.jpg',
      beamRadius: 230,
      backTo: 'l1_to_l2',
      backLabel: '退回 Level 1 过渡廊',
      preload: [
        'assets/l2_valves_macro.jpg',
        'assets/l2_dark_end_close.jpg',
        'assets/level4_office.jpg',
        'assets/reveal_level4_office.jpg',
        'assets/scare_pipe_1.jpg',
        'assets/scare_pipe_2.jpg',
      ],
      hotspots: [
        { id: 'valves_closeup', x: 18, y: 55, r: 120, label: '左侧三联压力阀组', kind: 'move' },
        { id: 'dark_vanishing_gaze', x: 49, y: 50, r: 95, label: '漆黑走廊尽头', kind: 'danger' },
        { id: 'l2_to_l4_door', x: 80, y: 58, r: 120, label: '右侧未锁维护门', kind: 'move', alignLeft: true },
      ],
    },

    l2_valves: {
      id: 'l2_valves',
      zone: 'level2',
      mode: 'horror',
      title: 'Level 2 · 三联耦合压差阀组',
      tabTitle: 'MANIFOLD // 三联耦合压差',
      faviconTone: 'amber',
      meta: 'COUPLED HYDRAULIC MANIFOLD · TARGET 30–40 BAR',
      image: 'assets/l2_valves_macro.jpg',
      beamRadius: 255,
      backTo: 'level2',
      backLabel: '退回管道走廊',
      preload: ['assets/level2_pipes.jpg'],
      hotspots: [
        { id: 'valve_a', x: 24, y: 66, r: 108, label: '旋转左阀 A（冷凝）', kind: 'inspect' },
        { id: 'valve_b', x: 50, y: 66, r: 108, label: '旋转中阀 B（主干）', kind: 'inspect' },
        { id: 'valve_c', x: 76, y: 66, r: 108, label: '旋转右阀 C（旁路）', kind: 'inspect', alignLeft: true },
        { id: 'valve_reset', x: 50, y: 86, r: 85, label: '拉动泄压复位杆', kind: 'inspect' },
      ],
    },

    l2_dark: {
      id: 'l2_dark',
      zone: 'level2',
      mode: 'horror',
      title: 'Level 2 · 灼热深廊',
      tabTitle: '温度超过 48°C',
      faviconTone: 'danger',
      meta: '48.6°C · 极端高温死廊',
      image: 'assets/l2_dark_end_close.jpg',
      beamRadius: 195,
      backTo: 'level2',
      backLabel: '立刻掉头撤回',
      preload: ['assets/scare_pipe_1.jpg', 'assets/scare_pipe_2.jpg'],
      hotspots: [
        { id: 'dark_entity_approach', x: 50, y: 52, r: 120, label: '黑暗深处的佝偻轮廓', kind: 'danger' },
      ],
    },

    /* ==================== ACT 4: LEVEL 4 & THE END TRAP ==================== */
    level4: {
      id: 'level4',
      zone: 'level4',
      mode: 'dim',
      rain: true,
      title: 'Level 4 · 废弃办公室',
      tabTitle: '别看那扇暖色的窗',
      faviconTone: 'office',
      meta: 'CLASS 1 · 窗外冷雨 · OMEGA 节点',
      image: 'assets/level4_office.jpg',
      revealImage: 'assets/reveal_level4_office.jpg',
      beamRadius: 240,
      preload: [
        'assets/l4_corridor_neon.jpg',
        'assets/scare_window_1.jpg',
        'assets/scare_window_2.jpg',
        'assets/scare_window_3.jpg',
      ],
      hotspots: [
        { id: 'omega_crt', x: 21.5, y: 57, r: 115, label: 'M.E.G. 复古终端', kind: 'inspect' },
        { id: 'golden_window', x: 54.5, y: 41, r: 125, label: '未涂黑的金色雨窗', kind: 'danger' },
        { id: 'l4_exit_hall', x: 90, y: 50, r: 110, label: '右侧出口走廊', kind: 'move', alignLeft: true },
      ],
    },

    l4_corridor: {
      id: 'l4_corridor',
      zone: 'level4',
      mode: 'dim',
      rain: true,
      title: 'Level 4 · 走廊分岔',
      tabTitle: '视线之外',
      faviconTone: 'office',
      meta: 'LINE-OF-SIGHT ANOMALY',
      image: 'assets/l4_corridor_neon.jpg',
      beamRadius: 240,
      backTo: 'level4',
      backLabel: '退回办公大厅',
      preload: [
        'assets/the_end_library.jpg',
        'assets/reveal_the_end_library.jpg',
        'assets/scare_end_1.jpg',
        'assets/scare_end_2.jpg',
        'assets/scare_end_3.jpg',
      ],
      hotspots: [
        { id: 'return_to_l2', x: 20, y: 55, r: 120, label: '左侧灰色维护门', kind: 'move' },
        { id: 'bait_neon_door', x: 80, y: 55, r: 120, label: '泛光的白色 EXIT 门', kind: 'danger', alignLeft: true },
      ],
    },

    the_end: {
      id: 'the_end',
      zone: 'the_end',
      mode: 'vacuum',
      title: '终末 · The End',
      tabTitle: '已安全返回前厅',
      faviconTone: 'end',
      meta: '声压 -6.2 dB · 异常静谧',
      image: 'assets/the_end_library.jpg',
      revealImage: 'assets/reveal_the_end_library.jpg',
      beamRadius: 215,
      preload: ['assets/scare_end_1.jpg', 'assets/scare_end_2.jpg', 'assets/scare_end_3.jpg'],
      hotspots: [
        { id: 'end_crt_bait', x: 49.5, y: 55, r: 115, label: '中央老式电脑', kind: 'danger' },
        { id: 'end_aisle_shadow', x: 43.8, y: 49, r: 85, label: '书架深处的静默人影', kind: 'danger' },
        { id: 'end_escape_door', x: 84.5, y: 49, r: 115, label: '右侧浅木暗门', kind: 'move', alignLeft: true },
      ],
    },

    /* ==================== ACT 5: THE HUB ==================== */
    hub: {
      id: 'hub',
      zone: 'hub',
      mode: 'horror',
      title: '枢纽 · The Hub',
      tabTitle: 'THE HUB // 全层级地下中枢',
      faviconTone: 'hub',
      meta: 'SUBTERRANEAN NEXUS · ROW 07',
      image: 'assets/the_hub.jpg',
      beamRadius: 245,
      preload: ['assets/hub_door37_macro.jpg', 'assets/level37_poolrooms.jpg'],
      hotspots: [
        { id: 'hub_row7_back', x: 19, y: 57, r: 120, label: '第 7 排永久门 (→ Level 1)', kind: 'move' },
        { id: 'hub_tunnel_deep', x: 50, y: 54, r: 105, label: '无尽地下沥青主道', kind: 'inspect' },
        { id: 'hub_door37_approach', x: 84, y: 58, r: 125, label: '37 号重型铁门', kind: 'move', alignLeft: true },
      ],
    },

    hub_door37: {
      id: 'hub_door37',
      zone: 'hub',
      mode: 'horror',
      title: '枢纽 · 37 号单向铁门',
      tabTitle: 'DOOR 037 // SUBLIMITY',
      faviconTone: 'pool',
      meta: 'ONE-WAY VAULT · KEY #037',
      image: 'assets/hub_door37_macro.jpg',
      beamRadius: 250,
      backTo: 'hub',
      backLabel: '退回枢纽大道',
      preload: ['assets/level37_poolrooms.jpg', 'assets/l37_sanctuary_steps.jpg'],
      hotspots: [
        {
          id: 'unlock_door37',
          x: 54,
          y: 39,
          r: 125,
          label: '037 号黄铜锁孔',
          kind: 'noclip',
          holdMs: 1350,
        },
        { id: 'threshold_glow', x: 50, y: 84, r: 125, label: '门底翡翠水波光斑', kind: 'inspect' },
      ],
    },

    /* ==================== ACT 6: LEVEL 37 SUBLIMITY (THE POOLROOMS) ==================== */
    level37: {
      id: 'level37',
      zone: 'level37',
      mode: 'sanctuary',
      title: 'Level 37 · 崇高',
      tabTitle: 'Level 37 · 崇高（Class 0 · 无实体）',
      faviconTone: 'pool',
      meta: 'CLASS 0 · DEVOID OF ENTITIES · 27.8°C',
      image: 'assets/level37_poolrooms.jpg',
      beamRadius: 250,
      preload: ['assets/l37_sanctuary_steps.jpg'],
      hotspots: [
        { id: 'sky_0', x: 21, y: 15, r: 115, label: '左天窗 · 调谐共振', kind: 'inspect' },
        { id: 'sky_1', x: 50, y: 14, r: 115, label: '中天窗 · 调谐共振', kind: 'inspect' },
        { id: 'sky_2', x: 78.5, y: 15, r: 115, label: '右天窗 · 调谐共振', kind: 'inspect', alignLeft: true },
        { id: 'enter_sanctuary_steps', x: 50, y: 56, r: 130, label: '中央白瓷圣殿拱门', kind: 'move' },
        { id: 'deep_tunnel_l43', x: 83.5, y: 66, r: 115, label: '幽暗弯曲水道 (Level 43)', kind: 'danger', alignLeft: true },
      ],
    },

    l37_steps: {
      id: 'l37_steps',
      zone: 'level37',
      mode: 'sanctuary',
      title: 'Level 37 · 圣光台阶',
      tabTitle: 'SUBLIMITY // M.E.G. ARCHIVE READY',
      faviconTone: 'pool',
      meta: 'CLASS 0 SANCTUARY · FINAL THRESHOLD',
      image: 'assets/l37_sanctuary_steps.jpg',
      beamRadius: 270,
      backTo: 'level37',
      backLabel: '退回主泳池厅',
      preload: [],
      hotspots: [
        { id: 'finish_true_ending', x: 50, y: 40, r: 165, label: '步入纯粹日光 · 签署档案', kind: 'noclip', holdMs: 900 },
      ],
    },
  };

  /* ==================== LEVEL 4 OMEGA TERMINAL FILES (PURE DEDUCTIVE CLUES) ==================== */
  const TERMINAL_FILES = [
    {
      id: 'omega',
      name: '01_OMEGA_BRIEF.TXT',
      body: `M.E.G. BASE OMEGA // LEVEL 4 生存与工程验收简报
================================================
生存难度：Class 1（安全、稳定、极少实体）
本层是后室中 Object 1（杏仁水）储量最丰富的中转枢纽。
依据最新 Wikidot 规范，标准杏仁水提供可靠水分与 600kcal 营养，
并非“一键回理智魔药”。终端输入 REFILL 可开启冷水机补给。

[南侧封窗工程验收清单]
  批次 A：窗格 #01 至 #08 ———— 已彻底涂黑密封 [PASS]
  批次 B：窗格 #10 至 #12 ———— 已彻底涂黑密封 [PASS]
  异常项：尚余 1 扇窗格未通过涂黑验收（见 02 号高危日志）。

[视线法则（LINE-OF-SIGHT RULE）]
在本层走廊中定位真实出口后，切忌将目光移向反方向的诱饵过久；
一旦背离真实门廊超过数秒，该出口会在视线死角中彻底抹消。`,
    },
    {
      id: 'windows',
      name: '02_ENTITY_02_ALERT.LOG',
      body: `最高危警告 // ENTITY 2（窗户 / THE WINDOWS）
================================================
大厅正中那扇【唯一未被涂黑、在暴雨中透出温暖金光】的外窗
已确认为捕食性认知实体 Entity 2——绝不可触碰或点击该窗口！

[安全勘测附注]
该异常窗格对应的工程编号，已被设为今日 LOCKER-37 动态授权码的【后 2 位】。
除通过 01 号封窗清单反推外，亦可开启 365nm 紫外光谱在窗框边缘远程核对编号
（切勿点击窗面）。

另：右侧走廊尽头泛着诡异白光的「EXIT」门并非出口，
推开将直坠 -6.2 dB 死寂陷阱层级「终末（The End）」。`,
    },
    {
      id: 'hub_doc',
      name: '03_HUB_ROUTE_CANON.DOC',
      body: `Wikidot 社区核验 // 「枢纽（THE HUB）」残片 III / III
================================================
Level 4 无法直通 Level 37（崇高）。
携带 Level Key #37 退回 Level 2 → 返程回 Level 1 入口分岔廊，
方可执行完整的 7 步枢纽进入协议：

  [残片 I/III]  已归档于 Level 0 马尼拉房间案头活页本
  [残片 II/III] 已用 365nm 紫外荧光涂料标记于 Level 1 中央混凝土柱
  [残片 III/III] 抵达两扇一模一样的铁门静室后：
                 先推开【B 门】，在完全相同的房间里再推开【A 门】。

任何一步失误都会触发空间重置，将你抛回仓库大厅。`,
    },
    {
      id: 'locker',
      name: '04_LOCKER_37.ENC',
      body: `受限物资 // LEVEL KEY #037 加密保管柜
================================================
对应目标：Level 37「崇高 / The Poolrooms」（Class 0 · 无实体）
使用方式：持黄铜密钥在「枢纽」开启 37 号单向重型铁门。

[动态口令验证协议]
请在下方命令行手动输入四位授权码：

    UNLOCK <4位数字>

  · 前 2 位：Level 1 中央柱面 365nm 紫外光谱标记的 M.E.G. 勘探区号（SECTOR ??）
  · 后 2 位：Level 4 南侧唯一未涂黑异常窗格的工程编号（BAY ??）

（输入 REFILL 补满杏仁水，输入 HELP 查看可用指令）`,
    },
  ];

  /* ==================== 60-SECOND CRYPTIC M.E.G. RADIO HINTS (NEVER SPOILS ANSWERS) ==================== */
  const RADIO_HINTS = {
    frontrooms:
      '「……滋……04 号展廊的浇筑墙并非实心。把光圈停在透出异样淡黄微光的垂直接缝上，试着持续施力不要中途松开……」',
    level0:
      '「……滋……靠双腿走不出非欧迷宫。主厅柱面的炭笔刻痕记着让静室显形的节奏；至于彻底离开 Level 0——注意头顶荧光灯每隔几秒压降变暗、嗡鸣沉下去的那短短两秒……」',
    manila:
      '「……滋……马尼拉房间只是暂歇的孤岛，案头记录着切出的物理法则与第一段枢纽步法。读完就回主厅，等灯管电压跌落时挤压右侧暗墙……」',
    level1:
      '「……滋……补给箱里的 M.E.G. 手电藏着第二段不可见光谱（按 F 或右键切换 365nm UV），去照一照中央混凝土柱；熄灯时戴紧耳机听脚步从哪侧耳畔逼近，将光束缓缓移向相反一侧保持镇定……」',
    level2:
      '「……滋……三根高压管路互相耦合，盲拧会冲破 105 bar 极限。贴近表盘下方的铜牌耦合比例，算出让 A、B、C 三针同时落入 30–40 bar 绿带的组合；卡死可随时拉动下方复位杆……」',
    level4:
      '「……滋……保管柜需要四位动态授权码：前两位藏在 Level 1 柱面的紫外标记里，后两位就藏在 01 号封窗清单缺失的那扇窗格编号中。退回走廊时千万别盯着右侧假 EXIT 太久，否则真门会在视线外抹消……」',
    the_end:
      '「……滋……声压 -6.2 dB 的死寂里，绝对不要碰中央老式电脑。识破骗局后把光圈挪离机器与人影，在彻底静止里数清右侧书架深处传来的三声轻叩……」',
    hub:
      '「……滋……地下中枢的 37 号单向铁门只认 Level 4 保管柜里的黄铜密钥；若尚未取得，左侧第 7 排永久门随时能送你回 Level 1……」',
    level37:
      '「……滋……三座几何天窗各有四档音高。边调谐边听三音共振是否还有刺耳拍频，同时观察水面光环何时从破碎抖动的青色虚线凝为完整的金色同心圆……」',
  };

  /* ==================== WIKIDOT ARCHIVE NOTES ==================== */
  const ARCHIVE_NOTES = {
    noclip: {
      title: '切出现实（No-clipping）',
      body: '在现实薄弱裂缝处持续挤压穿行会坠入后室 Level 0；而离开 Level 0 的唯一正统方式也是在镇流器电压跌落窗口切出暗墙，恒定抵达 Level 1。',
    },
    manila: {
      title: '马尼拉房间（The Manila Room）',
      body: 'Level 0 中唯一不受孤立效应影响的素色静室，存放 M.E.G. 切出手册与枢纽残片 I；它本身是安全死胡同，并非出口。',
    },
    level1: {
      title: 'Level 1 · 宜居地带（Class 1）',
      body: '潮湿混凝土仓库，供电极不稳定；熄灯期间暗处笑魇会沿左右通道巡游，需靠听声辨位与静止屏息躲避。补给箱含杏仁水与 365nm 紫外手电。',
    },
    level2: {
      title: 'Level 2 · 管道噩梦（Class 2）',
      body: '沿 Level 1 延伸走廊自然过渡进入。密布黑液与互相耦合的高压蒸汽管路，深处超过 43°C 且潜伏暗影实体；泄压后推开未锁维护门直通 Level 4。',
    },
    level4: {
      title: 'Level 4 · 废弃办公室（Class 1）',
      body: '杏仁水最丰富的中转区。严禁触碰未涂黑的金色窗户（Entity 2 陷阱）；遵循视线法则——对真实出口移开视线过久会导致门廊消失。',
    },
    the_end: {
      title: '终末（The End）· 虚假结局陷阱',
      body: '声压 -6.2 dB 的死寂图书馆，伪造“安全返回前厅”的假通关页面。绝不可碰中央电脑；识破骗局并静默听取右侧三声轻叩方可脱险。',
    },
    hub: {
      title: '枢纽（The Hub）',
      body: '地下沥青全层级中枢。仅能从 Level 1 按「折返→左→右→左→右→B→A」精确进入。第 7 排门永久回 Level 1，37 号重门需 Level Key #37 且为单向。',
    },
    level37: {
      title: 'Level 37 · 崇高（Class 0）',
      body: '纯白瓷砖与翡翠静水圣殿，已确认完全不存在任何实体。Wikidot 社区并无官方保底直回前厅出口；幽暗水道通往 Level 43，深潜通往 Level 130。',
    },
  };

  /* ==================== SVG TOPOLOGY MAP NODES ==================== */
  const MAP_NODES = [
    { id: 'frontrooms', label: '前厅', sub: 'SOLSTICE', x: 74, y: 155 },
    { id: 'level0', label: 'Level 0', sub: '教学关卡', x: 186, y: 155 },
    { id: 'manila', label: '马尼拉房', sub: '安全死胡同', x: 186, y: 64 },
    { id: 'level1', label: 'Level 1', sub: '宜居地带', x: 316, y: 155 },
    { id: 'level2', label: 'Level 2', sub: '管道噩梦', x: 454, y: 224 },
    { id: 'level4', label: 'Level 4', sub: '废弃办公室', x: 590, y: 224 },
    { id: 'the_end', label: '终末', sub: '假结局陷阱', x: 726, y: 224 },
    { id: 'hub', label: '枢纽', sub: 'THE HUB', x: 472, y: 78 },
    { id: 'level37', label: 'Level 37', sub: '崇高 · C0', x: 690, y: 78 },
  ];

  const MAP_EDGES = [
    ['frontrooms', 'level0'],
    ['level0', 'manila'],
    ['level0', 'level1'],
    ['level1', 'level2'],
    ['level1', 'hub'],
    ['level2', 'level4'],
    ['level4', 'the_end'],
    ['hub', 'level37'],
  ];

  global.BackroomsWorld = {
    SCARES,
    SCENES,
    TERMINAL_FILES,
    RADIO_HINTS,
    ARCHIVE_NOTES,
    MAP_NODES,
    MAP_EDGES,
  };
})(window);
