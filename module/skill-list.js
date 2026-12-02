/**
 * skill-list.js - 战斗技能配置
 *
 * 结构说明：
 * - id: 唯一标识符（英文），用于存档和战斗传参
 * - name: 显示名称（中文）
 * - description: 技能总体描述（不随等级变化的风味文本）
 * - category: 分类标签，用于 UI 分组和筛选
 *     候选值: "攻击" | "防御" | "辅助" | "控制"
 * - memorySlots: 该技能装备后固定占用的记忆点数
 * - triggerTiming: 技能触发时机（战斗页面据此挂钩逻辑）
 * - levels: 长度为 5 的数组，索引 0~4 对应 Lv1~Lv5
 *     每级包含：
 *       cost        - 学习价格（金钱）
 *       requires    - 前置条件对象（与 special-event.js 的 conditions 格式一致）
 *       effectDesc  - 该等级效果的文字说明
 *       params      - 传入战斗页面的数值参数（键值对，具体含义由 triggerTiming 决定）
 *
 * 结算备注：
 * - 「主伤害前置乘算/修正」：技能效果先作用到本次攻击主伤害，再进入防御/格挡/穿甲/暴击等常规结算。
 *   当前代表：肉斩骨断（onSpecialUse）。
 * - 「真实伤害式后置追加」：主伤害先按常规结算完成，技能再以独立追加段直接扣除生命，
 *   不再经过防御/格挡/穿甲/暴击二次结算，体感更接近“真实伤害”。
 *   当前代表：绷急孝典乐、小梨飞刀、开山九式、猿臂拳、无剑真意。
 * - 「非伤害型修正」：技能效果主要表现为回血、回气、削气、减伤、反伤等，不属于上述两类追加伤害。
 *
 * triggerTiming 候选值：
 *   onTauntHitDefend - 嘲讽命中防御时
 *   onAttackHit      - 任意攻击（轻/重/绝招）命中时
 *   onDefend         - 选择防御时（回合结算阶段）
 *   onGather         - 选择集气时
 *   onTakeDamage     - 受到伤害时
 *   onSpecialUse     - 使用绝招时
 *   onBattleStart    - 战斗开始时
 *   onCrit           - 暴击触发时
 *   passive          - 被动常驻
 *
 * 依赖关系：
 * 无依赖，纯配置文件
 */

const skillList = {

    // ============================================================
    // 绷急孝典乐 —— 控制系 | onTauntHitDefend
    // 结算类型：真实伤害式后置追加
    // 嘲讽命中防御时，额外造成一次基于攻击力的伤害
    // 设计思路：奖励玩家精准读出对手防御的操作，让嘴炮不再只是
    // 功能性控制，而是附带惩罚伤害的进攻手段。
    // ============================================================
    beng_ji_xiao_dian_le: {
        id: "beng_ji_xiao_dian_le",
        name: "Băng Cấp Hiếu Điển Nhạc",
        description: "Dùng lời lẽ kích động đối thủ, khiến đối phương phân tâm mà lộ sơ hở. Khi Khiêu Khích trúng lúc địch Phòng Ngự, gây thêm một lần sát thương dựa trên Công Kích.",
        category: "控制",
        memorySlots: 1,
        triggerTiming: "onTauntHitDefend",
        levels: [
            {
                cost: 1000,
                requires: { "npcFavorability.G": { min: 15 } },
                effectDesc: "Khi Khiêu Khích trúng địch Phòng Ngự, gây thêm sát thương bằng 0.2 lần Công Kích",
                params: { extraDamageRatio: 0.2 }
            },
            {
                cost: 1500,
                requires: {
                    "playerStats.声望": { min: 20 },
                    "npcFavorability.G": { min: 30 }
                },
                effectDesc: "Khi Khiêu Khích trúng địch Phòng Ngự, gây thêm sát thương bằng 0.4 lần Công Kích",
                params: { extraDamageRatio: 0.4 }
            },
            {
                cost: 2500,
                requires: {
                    "playerStats.声望": { min: 50 },
                    "npcFavorability.G": { min: 45 }
                },
                effectDesc: "Khi Khiêu Khích trúng địch Phòng Ngự, gây thêm sát thương bằng 0.6 lần Công Kích",
                params: { extraDamageRatio: 0.6 }
            },
            {
                cost: 4000,
                requires: {
                    "playerStats.声望": { min: 100 },
                    "npcFavorability.G": { min: 60 }
                },
                effectDesc: "Khi Khiêu Khích trúng địch Phòng Ngự, gây thêm sát thương bằng 0.8 lần Công Kích",
                params: { extraDamageRatio: 0.8 }
            },
            {
                cost: 6000,
                requires: {
                    "playerStats.声望": { min: 160 },
                    "npcFavorability.G": { min: 75 }
                },
                effectDesc: "Khi Khiêu Khích trúng địch Phòng Ngự, gây thêm sát thương bằng 1.0 lần Công Kích",
                params: { extraDamageRatio: 1.0 }
            }
        ]
    },

    // ============================================================
    // 冰心诀 —— 辅助系 | onGather
    // 结算类型：非伤害型修正（回气）
    // 仅在连续集气时额外获得能量
    // 设计思路：鼓励玩家维持稳定调息节奏，而不是任意插入一次
    // 集气就白拿收益。只有上一回合也是集气时，本回合集气才获得
    // 额外能量，更适合蓄势型打法。
    // ============================================================
    bin_xin_jue: {
        id: "bin_xin_jue",
        name: "Băng Tâm Quyết",
        description: "Ngưng thần thủ nhất, trừng tâm tĩnh khí. Chỉ khi liên tiếp Tụ Khí mới có thể nhận thêm nội lực.",
        category: "辅助",
        memorySlots: 3,
        triggerTiming: "onGather",
        levels: [
            {
                cost: 4000,
                requires: { "npcFavorability.B": { min: 15 } },
                effectDesc: "Khi liên tiếp Tụ Khí nhận thêm 0.2 điểm nội lực",
                params: { extraEnergy: 0.2 }
            },
            {
                cost: 6000,
                requires: {
                    "playerStats.学识": { min: 30 },
                    "npcFavorability.B": { min: 30 }
                },
                effectDesc: "Khi liên tiếp Tụ Khí nhận thêm 0.4 điểm nội lực",
                params: { extraEnergy: 0.4 }
            },
            {
                cost: 9000,
                requires: {
                    "playerStats.学识": { min: 70 },
                    "npcFavorability.B": { min: 45 }
                },
                effectDesc: "Khi liên tiếp Tụ Khí nhận thêm 0.6 điểm nội lực",
                params: { extraEnergy: 0.6 }
            },
            {
                cost: 15000,
                requires: {
                    "playerStats.学识": { min: 120 },
                    "npcFavorability.B": { min: 60 }
                },
                effectDesc: "Khi liên tiếp Tụ Khí nhận thêm 0.8 điểm nội lực",
                params: { extraEnergy: 0.8 }
            },
            {
                cost: 25000,
                requires: {
                    "playerStats.学识": { min: 180 },
                    "npcFavorability.B": { min: 75 }
                },
                effectDesc: "Khi liên tiếp Tụ Khí nhận thêm 1.0 điểm nội lực",
                params: { extraEnergy: 1.0 }
            }
        ]
    },

    // ============================================================
    // 肉斩骨断 —— 攻击系 | onSpecialUse
    // 结算类型：主伤害前置乘算/修正
    // 使用绝招时，根据已损失生命比例获得额外伤害倍率
    // 设计思路：绝招花5气且一般在关键时刻使用，此技能奖励"背水
    // 一战"的冒险——血越少绝招越痛。最高等级满血时也有基础加成。
    // params.baseBonusRatio: 无论血量多少都有的基础加成
    // params.maxBonusRatio: 残血时的最大额外加成（线性插值）
    // 实际倍率 = baseBonusRatio + maxBonusRatio × (1 - 当前HP/最大HP)
    // ============================================================
    rou_zhan_gu_duan: {
        id: "rou_zhan_gu_duan",
        name: "Nhục Trảm Cốt Đoạn",
        description: "Trí chi tử địa nhi hậu sinh. Khi thi triển Tuyệt Chiêu, Sinh Mệnh càng thấp thì sát thương gây ra càng cao.",
        category: "攻击",
        memorySlots: 1,
        triggerTiming: "onSpecialUse",
        levels: [
            {
                cost: 1000,
                requires: {
                    "playerStats.武学": { min: 20 },
                    "npcFavorability.I": { min: 15 }
                },
                effectDesc: "Sát thương Tuyệt Chiêu +0~15% (tùy theo tỷ lệ Sinh Mệnh đã mất)",
                params: { baseBonusRatio: 0, maxBonusRatio: 0.15 }
            },
            {
                cost: 1500,
                requires: {
                    "playerStats.武学": { min: 50 },
                    "npcFavorability.I": { min: 30 }
                },
                effectDesc: "Sát thương Tuyệt Chiêu +5%~25% (tùy theo tỷ lệ Sinh Mệnh đã mất)",
                params: { baseBonusRatio: 0.05, maxBonusRatio: 0.25 }
            },
            {
                cost: 2500,
                requires: {
                    "playerStats.武学": { min: 90 },
                    "npcFavorability.I": { min: 45 }
                },
                effectDesc: "Sát thương Tuyệt Chiêu +10%~40% (tùy theo tỷ lệ Sinh Mệnh đã mất)",
                params: { baseBonusRatio: 0.10, maxBonusRatio: 0.40 }
            },
            {
                cost: 4000,
                requires: {
                    "playerStats.武学": { min: 140 },
                    "npcFavorability.I": { min: 60 }
                },
                effectDesc: "Sát thương Tuyệt Chiêu +15%~60% (tùy theo tỷ lệ Sinh Mệnh đã mất)",
                params: { baseBonusRatio: 0.15, maxBonusRatio: 0.60 }
            },
            {
                cost: 6000,
                requires: {
                    "playerStats.武学": { min: 200 },
                    "npcFavorability.I": { min: 75 }
                },
                effectDesc: "Sát thương Tuyệt Chiêu +20%~80% (tùy theo tỷ lệ Sinh Mệnh đã mất)",
                params: { baseBonusRatio: 0.20, maxBonusRatio: 0.80 }
            }
        ]
    },

    // ============================================================
    // 不动明王诀 —— 防御系 | onDefend
    // 结算类型：非伤害型修正（回血）
    // 选择防御时，回复一定比例的最大生命值
    // 设计思路：原版防御只减伤不回血，此技能让防御变成一个主动
    // 回血手段，鼓励玩家在合适时机选择防御而非一味进攻。
    // ============================================================
    tie_bu_shan: {
        id: "tie_bu_shan",
        name: "Bất Động Minh Vương Quyết",
        description: "Kim Chung Tráo Bất Động Minh Vương Quyết, khi Phòng Ngự tụ nội lực chữa thương. Chọn Phòng Ngự sẽ hồi phục một tỷ lệ Sinh Mệnh tối đa.",
        category: "防御",
        memorySlots: 2,
        triggerTiming: "onDefend",
        levels: [
            {
                cost: 1500,
                requires: { "npcFavorability.G": { min: 15 } },
                effectDesc: "Khi Phòng Ngự hồi phục 2.25% Sinh Mệnh tối đa",
                params: { healRatio: 0.0225 }
            },
            {
                cost: 2500,
                requires: {
                    "playerStats.武学": { min: 30 },
                    "npcFavorability.G": { min: 30 }
                },
                effectDesc: "Khi Phòng Ngự hồi phục 3.75% Sinh Mệnh tối đa",
                params: { healRatio: 0.0375 }
            },
            {
                cost: 4000,
                requires: {
                    "playerStats.武学": { min: 60 },
                    "npcFavorability.G": { min: 45 }
                },
                effectDesc: "Khi Phòng Ngự hồi phục 5.25% Sinh Mệnh tối đa",
                params: { healRatio: 0.0525 }
            },
            {
                cost: 6000,
                requires: {
                    "playerStats.武学": { min: 110 },
                    "npcFavorability.G": { min: 60 }
                },
                effectDesc: "Khi Phòng Ngự hồi phục 6.75% Sinh Mệnh tối đa",
                params: { healRatio: 0.0675 }
            },
            {
                cost: 9000,
                requires: {
                    "playerStats.武学": { min: 170 },
                    "npcFavorability.G": { min: 75 }
                },
                effectDesc: "Khi Phòng Ngự hồi phục 8.25% Sinh Mệnh tối đa",
                params: { healRatio: 0.0825 }
            }
        ]
    },

    // ============================================================
    // 小梨飞刀 —— 攻击系 | onAttackHit
    // 结算类型：真实伤害式后置追加
    // 轻击命中正在集气或嘲讽的目标时，追加暗器伤害
    // 设计思路：趁敌人无防备时乘虚而入。残血目标追加伤害更高。
    // 触发条件：玩家轻击命中 + 目标本回合选择集气或嘲讽
    // 追加伤害 = basicDamage × extraDamageRatio × lowHealthBonusMultiplier
    // ============================================================
    xiao_li_fei_dao: {
        id: "xiao_li_fei_dao",
        name: "Tiểu Lê Phi Đao",
        description: "Tuyệt kỹ ám khí Đường Môn, thừa lúc địch Tụ Khí hoặc Khiêu Khích sơ hở mà phóng ám khí đánh lén. Mục tiêu tàn huyết chịu sát thương càng cao.",
        category: "攻击",
        memorySlots: 2,
        triggerTiming: "onAttackHit",
        levels: [
            {
                cost: 1500,
                requires: { "npcFavorability.J": { min: 15 } },
                effectDesc: "Khinh Kích trúng mục tiêu Tụ Khí/Khiêu Khích gây thêm sát thương bằng 0.12 lần Công Kích (tàn huyết ×1.3)",
                params: { extraDamageRatio: 0.12, lowHealthBonusMultiplier: 1.3, requireLightAttack: true, requireTargetGatherOrTaunt: true }
            },
            {
                cost: 2500,
                requires: {
                    "playerStats.武学": { min: 25 },
                    "npcFavorability.J": { min: 30 }
                },
                effectDesc: "Khinh Kích trúng mục tiêu Tụ Khí/Khiêu Khích gây thêm sát thương bằng 0.2 lần Công Kích (tàn huyết ×1.35)",
                params: { extraDamageRatio: 0.2, lowHealthBonusMultiplier: 1.35, requireLightAttack: true, requireTargetGatherOrTaunt: true }
            },
            {
                cost: 4000,
                requires: {
                    "playerStats.武学": { min: 55 },
                    "npcFavorability.J": { min: 45 }
                },
                effectDesc: "Khinh Kích trúng mục tiêu Tụ Khí/Khiêu Khích gây thêm sát thương bằng 0.28 lần Công Kích (tàn huyết ×1.4)",
                params: { extraDamageRatio: 0.28, lowHealthBonusMultiplier: 1.4, requireLightAttack: true, requireTargetGatherOrTaunt: true }
            },
            {
                cost: 6000,
                requires: {
                    "playerStats.武学": { min: 100 },
                    "npcFavorability.J": { min: 60 }
                },
                effectDesc: "Khinh Kích trúng mục tiêu Tụ Khí/Khiêu Khích gây thêm sát thương bằng 0.336 lần Công Kích (tàn huyết ×1.5)",
                params: { extraDamageRatio: 0.336, lowHealthBonusMultiplier: 1.5, requireLightAttack: true, requireTargetGatherOrTaunt: true }
            },
            {
                cost: 9000,
                requires: {
                    "playerStats.武学": { min: 160 },
                    "npcFavorability.J": { min: 75 }
                },
                effectDesc: "Khinh Kích trúng mục tiêu Tụ Khí/Khiêu Khích gây thêm sát thương bằng 0.4 lần Công Kích (tàn huyết ×1.6)",
                params: { extraDamageRatio: 0.4, lowHealthBonusMultiplier: 1.6, requireLightAttack: true, requireTargetGatherOrTaunt: true }
            }
        ]
    },

    // ============================================================
    // 开山九式 —— 攻击系 | onAttackHit
    // 结算类型：真实伤害式后置追加
    // 重击命中防御中的目标 或 重击克制对方轻击时，追加伤害
    // 设计思路：大开大合的斧法，破防或以重压轻时更强。
    // 触发条件：玩家重击命中 + (目标防御 或 目标轻击被克制)
    // 追加伤害 = basicDamage × extraDamageRatio × defendBonusMultiplier
    // ============================================================
    kai_shan_jiu_shi: {
        id: "kai_shan_jiu_shi",
        name: "Khai Sơn Cửu Thức",
        description: "Phủ pháp do Tiền Đường Quân truyền thụ, đại khai đại hợp, uy lực kinh người. Trọng Kích phá thủ hoặc khắc chế Khinh Kích sẽ gây thêm sát thương.",
        category: "攻击",
        memorySlots: 2,
        triggerTiming: "onAttackHit",
        levels: [
            {
                cost: 1500,
                requires: { "npcFavorability.C": { min: 15 } },
                effectDesc: "Trọng Kích khắc chế/phá thủ gây thêm sát thương bằng 0.3 lần Công Kích (phá thủ ×1.5)",
                params: { extraDamageRatio: 0.3, defendBonusMultiplier: 1.5, requireHeavyAttack: true, requireTargetDefendOrCountered: true }
            },
            {
                cost: 2500,
                requires: {
                    "playerStats.武学": { min: 30 },
                    "npcFavorability.C": { min: 30 }
                },
                effectDesc: "Trọng Kích khắc chế/phá thủ gây thêm sát thương bằng 0.5 lần Công Kích (phá thủ ×1.5)",
                params: { extraDamageRatio: 0.5, defendBonusMultiplier: 1.5, requireHeavyAttack: true, requireTargetDefendOrCountered: true }
            },
            {
                cost: 4000,
                requires: {
                    "playerStats.武学": { min: 65 },
                    "npcFavorability.C": { min: 45 }
                },
                effectDesc: "Trọng Kích khắc chế/phá thủ gây thêm sát thương bằng 0.7 lần Công Kích (phá thủ ×1.5)",
                params: { extraDamageRatio: 0.7, defendBonusMultiplier: 1.5, requireHeavyAttack: true, requireTargetDefendOrCountered: true }
            },
            {
                cost: 6000,
                requires: {
                    "playerStats.武学": { min: 110 },
                    "npcFavorability.C": { min: 60 }
                },
                effectDesc: "Trọng Kích khắc chế/phá thủ gây thêm sát thương bằng 0.84 lần Công Kích (phá thủ ×1.5)",
                params: { extraDamageRatio: 0.84, defendBonusMultiplier: 1.5, requireHeavyAttack: true, requireTargetDefendOrCountered: true }
            },
            {
                cost: 9000,
                requires: {
                    "playerStats.武学": { min: 170 },
                    "npcFavorability.C": { min: 75 }
                },
                effectDesc: "Trọng Kích khắc chế/phá thủ gây thêm sát thương bằng 1.0 lần Công Kích (phá thủ ×1.5)",
                params: { extraDamageRatio: 1.0, defendBonusMultiplier: 1.5, requireHeavyAttack: true, requireTargetDefendOrCountered: true }
            }
        ]
    },

    // ============================================================
    // 冰川点穴手 —— 控制系 | onAttackHit
    // 结算类型：非伤害型修正（削气）
    // 攻击命中正在集气的目标时，削减其能量
    // 设计思路：精准打穴，扰乱对方蓄力节奏。
    // 触发条件：玩家任意攻击命中 + 目标本回合选择集气
    // 基础削气 fixedEnergyLoss + 高能量追加 extraEnergyLoss
    // ============================================================
    bing_chuan_dian_xue_shou: {
        id: "bing_chuan_dian_xue_shou",
        name: "Băng Xuyên Điểm Huyệt Thủ",
        description: "Thủ pháp điểm huyệt chuyên dùng khi chấp pháp của Động Đình Quân, cắt đứt thế tụ lực của đối thủ, chuẩn xác tiêu hao nội lực.",
        category: "控制",
        memorySlots: 2,
        triggerTiming: "onAttackHit",
        levels: [
            {
                cost: 1500,
                requires: { "npcFavorability.B": { min: 20 } },
                effectDesc: "Đòn đánh trúng mục tiêu đang Tụ Khí sẽ tiêu hao 0.3 nội lực (mục tiêu có ≥5 khí trừ thêm 0.1)",
                params: { fixedEnergyLoss: 0.3, extraEnergyLoss: 0.1, highEnergyThreshold: 5, requireTargetGather: true }
            },
            {
                cost: 2500,
                requires: {
                    "playerStats.学识": { min: 35 },
                    "npcFavorability.B": { min: 35 }
                },
                effectDesc: "Đòn đánh trúng mục tiêu đang Tụ Khí sẽ tiêu hao 0.5 nội lực (mục tiêu có ≥5 khí trừ thêm 0.2)",
                params: { fixedEnergyLoss: 0.5, extraEnergyLoss: 0.2, highEnergyThreshold: 5, requireTargetGather: true }
            },
            {
                cost: 4000,
                requires: {
                    "playerStats.学识": { min: 75 },
                    "npcFavorability.B": { min: 50 }
                },
                effectDesc: "Đòn đánh trúng mục tiêu đang Tụ Khí sẽ tiêu hao 0.7 nội lực (mục tiêu có ≥5 khí trừ thêm 0.3)",
                params: { fixedEnergyLoss: 0.7, extraEnergyLoss: 0.3, highEnergyThreshold: 5, requireTargetGather: true }
            },
            {
                cost: 6000,
                requires: {
                    "playerStats.学识": { min: 125 },
                    "npcFavorability.B": { min: 65 }
                },
                effectDesc: "Đòn đánh trúng mục tiêu đang Tụ Khí sẽ tiêu hao 0.85 nội lực (mục tiêu có ≥5 khí trừ thêm 0.4)",
                params: { fixedEnergyLoss: 0.85, extraEnergyLoss: 0.4, highEnergyThreshold: 5, requireTargetGather: true }
            },
            {
                cost: 9000,
                requires: {
                    "playerStats.学识": { min: 185 },
                    "npcFavorability.B": { min: 80 }
                },
                effectDesc: "Đòn đánh trúng mục tiêu đang Tụ Khí sẽ tiêu hao 1.0 nội lực (mục tiêu có ≥5 khí trừ thêm 0.5)",
                params: { fixedEnergyLoss: 1.0, extraEnergyLoss: 0.5, highEnergyThreshold: 5, requireTargetGather: true }
            }
        ]
    },

    // ============================================================
    // 猿臂拳 —— 攻击系 | onTakeDamage
    // 结算类型：真实伤害式后置追加（受击先挂 buff，命中后独立追伤）
    // 受到伤害后，下次轻击或重击命中时追加伤害
    // 设计思路：以伤化力，受击后反打更猛。
    // 触发条件：上回合受伤 → 本回合轻击/重击命中
    // 追加伤害 = basicDamage × nextAttackBonusRatio
    // ============================================================
    yuan_bi_quan: {
        id: "yuan_bi_quan",
        name: "Viên Tí Quyền",
        description: "Quyền pháp do Phá Trận Tử truyền thụ, dẫu tay không vẫn chẳng hề kém cạnh binh khí. Sau khi chịu thương tích sẽ tích lực phản kích, đòn đánh kế tiếp gây thêm sát thương.",
        category: "攻击",
        memorySlots: 2,
        triggerTiming: "onTakeDamage",
        levels: [
            {
                cost: 1500,
                requires: { "npcFavorability.A": { min: 15 } },
                effectDesc: "Sau khi chịu thương tích, đòn đánh kế tiếp gây thêm sát thương bằng 0.2 lần Công Kích",
                params: { nextAttackBonusRatio: 0.2 }
            },
            {
                cost: 2500,
                requires: {
                    "playerStats.武学": { min: 30 },
                    "npcFavorability.A": { min: 30 }
                },
                effectDesc: "Sau khi chịu thương tích, đòn đánh kế tiếp gây thêm sát thương bằng 0.27 lần Công Kích",
                params: { nextAttackBonusRatio: 0.27 }
            },
            {
                cost: 4000,
                requires: {
                    "playerStats.武学": { min: 65 },
                    "npcFavorability.A": { min: 45 }
                },
                effectDesc: "Sau khi chịu thương tích, đòn đánh kế tiếp gây thêm sát thương bằng 0.33 lần Công Kích",
                params: { nextAttackBonusRatio: 0.33 }
            },
            {
                cost: 6000,
                requires: {
                    "playerStats.武学": { min: 110 },
                    "npcFavorability.A": { min: 60 }
                },
                effectDesc: "Sau khi chịu thương tích, đòn đánh kế tiếp gây thêm sát thương bằng 0.4 lần Công Kích",
                params: { nextAttackBonusRatio: 0.4 }
            },
            {
                cost: 9000,
                requires: {
                    "playerStats.武学": { min: 170 },
                    "npcFavorability.A": { min: 75 }
                },
                effectDesc: "Sau khi chịu thương tích, đòn đánh kế tiếp gây thêm sát thương bằng 0.45 lần Công Kích",
                params: { nextAttackBonusRatio: 0.45 }
            }
        ]
    },

    // ============================================================
    // 归义剑诀 —— 辅助系 | onAttackHit
    // 结算类型：非伤害型修正（回气）
    // 轻击命中正在集气或嘲讽的目标时，回复能量
    // 设计思路：以精妙剑势化力为气，趁隙调息。
    // 触发条件：玩家轻击命中 + 目标本回合选择集气或嘲讽
    // 回气量 = energyRecoveryRatio（固定值，不乘任何系数）
    // ============================================================
    gui_yi_jian_jue: {
        id: "gui_yi_jian_jue",
        name: "Sương Tuyết Táng Hoa",
        description: "Kiếm pháp tinh diệu của Linh Tuyết Phi, khi Khinh Kích trúng đối thủ đang Tụ Khí hoặc Khiêu Khích, mượn kiếm thế hóa lực thành khí để hồi phục nội lực.",
        category: "辅助",
        memorySlots: 3,
        triggerTiming: "onAttackHit",
        levels: [
            {
                cost: 4000,
                requires: { "npcFavorability.O": { min: 20 } },
                effectDesc: "Khinh Kích trúng mục tiêu Tụ Khí/Khiêu Khích hồi phục 0.8 điểm nội lực",
                params: { energyRecoveryRatio: 0.8, requireLightAttack: true, requireTargetGatherOrTaunt: true }
            },
            {
                cost: 6000,
                requires: {
                    "playerStats.武学": { min: 40 },
                    "npcFavorability.O": { min: 35 }
                },
                effectDesc: "Khinh Kích trúng mục tiêu Tụ Khí/Khiêu Khích hồi phục 1.1 điểm nội lực",
                params: { energyRecoveryRatio: 1.1, requireLightAttack: true, requireTargetGatherOrTaunt: true }
            },
            {
                cost: 9000,
                requires: {
                    "playerStats.武学": { min: 80 },
                    "npcFavorability.O": { min: 50 }
                },
                effectDesc: "Khinh Kích trúng mục tiêu Tụ Khí/Khiêu Khích hồi phục 1.4 điểm nội lực",
                params: { energyRecoveryRatio: 1.4, requireLightAttack: true, requireTargetGatherOrTaunt: true }
            },
            {
                cost: 15000,
                requires: {
                    "playerStats.武学": { min: 130 },
                    "npcFavorability.O": { min: 65 }
                },
                effectDesc: "Khinh Kích trúng mục tiêu Tụ Khí/Khiêu Khích hồi phục 1.7 điểm nội lực",
                params: { energyRecoveryRatio: 1.7, requireLightAttack: true, requireTargetGatherOrTaunt: true }
            },
            {
                cost: 25000,
                requires: {
                    "playerStats.武学": { min: 190 },
                    "npcFavorability.O": { min: 80 }
                },
                effectDesc: "Khinh Kích trúng mục tiêu Tụ Khí/Khiêu Khích hồi phục 2.0 điểm nội lực",
                params: { energyRecoveryRatio: 2.0, requireLightAttack: true, requireTargetGatherOrTaunt: true }
            }
        ]
    },

    // ============================================================
    // 无剑真意 —— 辅助系 | passive
    // 结算类型：真实伤害式后置追加（积层后命中独立爆发）
    // 行动轮转时积累剑意层，攻击命中时消耗全部剑意追加伤害
    // 设计思路：操作型技能，奖励切换行动的灵活打法。
    // 触发条件：本回合行动与上回合不同 → +1层剑意 → 攻击命中消耗
    // 追加伤害 = basicDamage × perStackDamageRatio × 剑意层数
    // ============================================================
    wu_jian_zhen_yi: {
        id: "wu_jian_zhen_yi",
        name: "Vô Kiếm Chân Ý",
        description: "Cảnh giới vô kiếm của Cơ Tự, gậy gỗ đôi đũa đều có thể thi triển kiếm pháp. Biến hóa chiêu thức để tích tụ kiếm ý, bộc phát khi đánh trúng địch.",
        category: "辅助",
        memorySlots: 3,
        triggerTiming: "passive",
        levels: [
            {
                cost: 4000,
                requires: { "npcFavorability.E": { min: 20 } },
                effectDesc: "Đổi hành động tích 1 tầng Kiếm Ý (tối đa 2 tầng), khi đánh trúng mỗi tầng gây thêm 0.1 lần Công Kích",
                params: { perStackDamageRatio: 0.1, maxStacks: 2 }
            },
            {
                cost: 6000,
                requires: {
                    "playerStats.学识": { min: 35 },
                    "npcFavorability.E": { min: 35 }
                },
                effectDesc: "Đổi hành động tích 1 tầng Kiếm Ý (tối đa 2 tầng), khi đánh trúng mỗi tầng gây thêm 0.14 lần Công Kích",
                params: { perStackDamageRatio: 0.14, maxStacks: 2 }
            },
            {
                cost: 9000,
                requires: {
                    "playerStats.学识": { min: 75 },
                    "npcFavorability.E": { min: 50 }
                },
                effectDesc: "Đổi hành động tích 1 tầng Kiếm Ý (tối đa 3 tầng), khi đánh trúng mỗi tầng gây thêm 0.18 lần Công Kích",
                params: { perStackDamageRatio: 0.18, maxStacks: 3 }
            },
            {
                cost: 15000,
                requires: {
                    "playerStats.学识": { min: 125 },
                    "npcFavorability.E": { min: 65 }
                },
                effectDesc: "Đổi hành động tích 1 tầng Kiếm Ý (tối đa 3 tầng), khi đánh trúng mỗi tầng gây thêm 0.22 lần Công Kích",
                params: { perStackDamageRatio: 0.22, maxStacks: 3 }
            },
            {
                cost: 25000,
                requires: {
                    "playerStats.学识": { min: 185 },
                    "npcFavorability.E": { min: 80 }
                },
                effectDesc: "Đổi hành động tích 1 tầng Kiếm Ý (tối đa 3 tầng), khi đánh trúng mỗi tầng gây thêm 0.25 lần Công Kích",
                params: { perStackDamageRatio: 0.25, maxStacks: 3 }
            }
        ]
    },

    // ============================================================
    // 灵狐剑法 —— 攻击系 | onAttackHit
    // 结算类型：真实伤害式后置追加
    // 攻击命中且上回合也是攻击时，追加一段伤害
    // ============================================================
    ling_hu_lian_zhan: {
        id: "ling_hu_lian_zhan",
        name: "Linh Hồ Kiếm Pháp",
        description: "Kiếm pháp do Tiêu Bạch Hô tự sáng tạo, chiêu thức linh động biến ảo, càng liên tiếp tiến công càng thêm thuận tay.",
        category: "攻击",
        memorySlots: 1,
        triggerTiming: "onAttackHit",
        levels: [
            {
                cost: 1000,
                requires: { "npcFavorability.D": { min: 15 } },
                effectDesc: "Khi liên tiếp tấn công đánh trúng, gây thêm sát thương bằng 0.32 lần Công Kích",
                params: { extraDamageRatio: 0.32, requireConsecutiveAttack: true }
            },
            {
                cost: 1500,
                requires: {
                    "playerStats.武学": { min: 25 },
                    "npcFavorability.D": { min: 30 }
                },
                effectDesc: "Khi liên tiếp tấn công đánh trúng, gây thêm sát thương bằng 0.56 lần Công Kích",
                params: { extraDamageRatio: 0.56, requireConsecutiveAttack: true }
            },
            {
                cost: 2500,
                requires: {
                    "playerStats.武学": { min: 55 },
                    "npcFavorability.D": { min: 45 }
                },
                effectDesc: "Khi liên tiếp tấn công đánh trúng, gây thêm sát thương bằng 0.8 lần Công Kích",
                params: { extraDamageRatio: 0.8, requireConsecutiveAttack: true }
            },
            {
                cost: 4000,
                requires: {
                    "playerStats.武学": { min: 100 },
                    "npcFavorability.D": { min: 60 }
                },
                effectDesc: "Khi liên tiếp tấn công đánh trúng, gây thêm sát thương bằng 0.96 lần Công Kích",
                params: { extraDamageRatio: 0.96, requireConsecutiveAttack: true }
            },
            {
                cost: 6000,
                requires: {
                    "playerStats.武学": { min: 160 },
                    "npcFavorability.D": { min: 75 }
                },
                effectDesc: "Khi liên tiếp tấn công đánh trúng, gây thêm sát thương bằng 1.12 lần Công Kích",
                params: { extraDamageRatio: 1.12, requireConsecutiveAttack: true }
            }
        ]
    },

    // ============================================================
    // 万卷归宗 —— 辅助系 | onTakeDamage
    // 结算类型：非伤害型修正（防御受击回气）
    // ============================================================
    wan_juan_gui_zong: {
        id: "wan_juan_gui_zong",
        name: "Thanh Điểu Hàm Thư",
        description: "Thi Diên Niên thông hiểu điển tịch Thiên Sơn, khi Phòng Ngự chịu đòn có thể mượn thế điều tức, hóa thế thủ bị động thành tích tụ nội lực.",
        category: "辅助",
        memorySlots: 2,
        triggerTiming: "onTakeDamage",
        levels: [
            {
                cost: 1500,
                requires: { "npcFavorability.F": { min: 15 } },
                effectDesc: "Khi Phòng Ngự chịu đòn, hồi phục 0.25 điểm nội lực",
                params: { energyRecovery: 0.25, requirePlayerDefending: true }
            },
            {
                cost: 2500,
                requires: {
                    "playerStats.学识": { min: 25 },
                    "npcFavorability.F": { min: 30 }
                },
                effectDesc: "Khi Phòng Ngự chịu đòn, hồi phục 0.4 điểm nội lực",
                params: { energyRecovery: 0.4, requirePlayerDefending: true }
            },
            {
                cost: 4000,
                requires: {
                    "playerStats.学识": { min: 55 },
                    "npcFavorability.F": { min: 45 }
                },
                effectDesc: "Khi Phòng Ngự chịu đòn, hồi phục 0.55 điểm nội lực",
                params: { energyRecovery: 0.55, requirePlayerDefending: true }
            },
            {
                cost: 6000,
                requires: {
                    "playerStats.学识": { min: 100 },
                    "npcFavorability.F": { min: 60 }
                },
                effectDesc: "Khi Phòng Ngự chịu đòn, hồi phục 0.7 điểm nội lực",
                params: { energyRecovery: 0.7, requirePlayerDefending: true }
            },
            {
                cost: 9000,
                requires: {
                    "playerStats.学识": { min: 160 },
                    "npcFavorability.F": { min: 75 }
                },
                effectDesc: "Khi Phòng Ngự chịu đòn, hồi phục 0.8 điểm nội lực",
                params: { energyRecovery: 0.8, requirePlayerDefending: true }
            }
        ]
    },

    // ============================================================
    // 连羽缠丝 —— 控制系 | onAttackHit
    // 结算类型：非伤害型修正（削气）
    // ============================================================
    lian_yu_chan_si: {
        id: "lian_yu_chan_si",
        name: "Liên Vũ Triền Ti",
        description: "Tác pháp Liên Vũ của Vũ Chúc nhu trung đới cương, khi Trọng Kích thừa hư đánh vào có thể trói buộc kinh mạch đối thủ, cắt đứt tiết tấu.",
        category: "控制",
        memorySlots: 1,
        triggerTiming: "onAttackHit",
        levels: [
            {
                cost: 1000,
                requires: { "npcFavorability.H": { min: 15 } },
                effectDesc: "Trọng Kích trúng mục tiêu không Phòng Ngự, không dùng Tuyệt Chiêu sẽ tiêu hao 0.3 điểm nội lực",
                params: { energyDrain: 0.3, requireHeavyAttack: true, requireTargetNonDefendOrSpecial: true }
            },
            {
                cost: 1500,
                requires: {
                    "playerStats.武学": { min: 25 },
                    "npcFavorability.H": { min: 30 }
                },
                effectDesc: "Trọng Kích trúng mục tiêu không Phòng Ngự, không dùng Tuyệt Chiêu sẽ tiêu hao 0.45 điểm nội lực",
                params: { energyDrain: 0.45, requireHeavyAttack: true, requireTargetNonDefendOrSpecial: true }
            },
            {
                cost: 2500,
                requires: {
                    "playerStats.武学": { min: 55 },
                    "npcFavorability.H": { min: 45 }
                },
                effectDesc: "Trọng Kích trúng mục tiêu không Phòng Ngự, không dùng Tuyệt Chiêu sẽ tiêu hao 0.6 điểm nội lực",
                params: { energyDrain: 0.6, requireHeavyAttack: true, requireTargetNonDefendOrSpecial: true }
            },
            {
                cost: 4000,
                requires: {
                    "playerStats.武学": { min: 100 },
                    "npcFavorability.H": { min: 60 }
                },
                effectDesc: "Trọng Kích trúng mục tiêu không Phòng Ngự, không dùng Tuyệt Chiêu sẽ tiêu hao 0.75 điểm nội lực",
                params: { energyDrain: 0.75, requireHeavyAttack: true, requireTargetNonDefendOrSpecial: true }
            },
            {
                cost: 6000,
                requires: {
                    "playerStats.武学": { min: 160 },
                    "npcFavorability.H": { min: 75 }
                },
                effectDesc: "Trọng Kích trúng mục tiêu không Phòng Ngự, không dùng Tuyệt Chiêu sẽ tiêu hao 0.9 điểm nội lực",
                params: { energyDrain: 0.9, requireHeavyAttack: true, requireTargetNonDefendOrSpecial: true }
            }
        ]
    },

    // ============================================================
    // 天象示警 —— 防御系 | onTakeDamage
    // 结算类型：非伤害型修正（集气受击减伤）
    // ============================================================
    tian_xiang_shi_jing: {
        id: "tian_xiang_shi_jing",
        name: "Thiên Tượng Thị Cảnh",
        description: "Lạc Tiềm U trời sinh nhạy bén với tinh tượng, lúc đang Tụ Khí nếu bị tập kích sẽ bản năng cảnh báo, né tránh trước một phần sát thương.",
        category: "防御",
        memorySlots: 1,
        triggerTiming: "onTakeDamage",
        levels: [
            {
                cost: 1000,
                requires: { "npcFavorability.K": { min: 20 } },
                effectDesc: "Khi đang Tụ Khí bị đánh trúng, giảm 8% sát thương",
                params: { gatherDamageReduction: 0.08, requirePlayerGathering: true }
            },
            {
                cost: 1500,
                requires: {
                    "playerStats.学识": { min: 35 },
                    "npcFavorability.K": { min: 35 }
                },
                effectDesc: "Khi đang Tụ Khí bị đánh trúng, giảm 12% sát thương",
                params: { gatherDamageReduction: 0.12, requirePlayerGathering: true }
            },
            {
                cost: 2500,
                requires: {
                    "playerStats.学识": { min: 75 },
                    "npcFavorability.K": { min: 50 }
                },
                effectDesc: "Khi đang Tụ Khí bị đánh trúng, giảm 16% sát thương",
                params: { gatherDamageReduction: 0.16, requirePlayerGathering: true }
            },
            {
                cost: 4000,
                requires: {
                    "playerStats.学识": { min: 125 },
                    "npcFavorability.K": { min: 65 }
                },
                effectDesc: "Khi đang Tụ Khí bị đánh trúng, giảm 20% sát thương",
                params: { gatherDamageReduction: 0.20, requirePlayerGathering: true }
            },
            {
                cost: 6000,
                requires: {
                    "playerStats.学识": { min: 185 },
                    "npcFavorability.K": { min: 80 }
                },
                effectDesc: "Khi đang Tụ Khí bị đánh trúng, giảm 25% sát thương",
                params: { gatherDamageReduction: 0.25, requirePlayerGathering: true }
            }
        ]
    },

    // ============================================================
    // 造化度厄针 —— 控制系 | onAttackHit
    // 结算类型：非伤害型修正（窃气）
    // ============================================================
    zao_hua_du_e_zhen: {
        id: "zao_hua_du_e_zhen",
        name: "Tạo Hóa Độ Ách Châm",
        description: "Châm pháp của Huyền Thiên Thanh âm thầm phong huyệt, khi Tuyệt Chiêu đánh trúng có thể đoạt lấy khí mạch đối thủ hóa thành của mình.",
        category: "控制",
        memorySlots: 3,
        triggerTiming: "onAttackHit",
        levels: [
            {
                cost: 4000,
                requires: { "npcFavorability.M": { min: 20 } },
                effectDesc: "Khi Tuyệt Chiêu đánh trúng, đoạt lấy 0.45 điểm nội lực",
                params: { energySteal: 0.45, requireSpecialAttack: true }
            },
            {
                cost: 6000,
                requires: {
                    "playerStats.学识": { min: 35 },
                    "npcFavorability.M": { min: 35 }
                },
                effectDesc: "Khi Tuyệt Chiêu đánh trúng, đoạt lấy 0.75 điểm nội lực",
                params: { energySteal: 0.75, requireSpecialAttack: true }
            },
            {
                cost: 9000,
                requires: {
                    "playerStats.学识": { min: 75 },
                    "npcFavorability.M": { min: 50 }
                },
                effectDesc: "Khi Tuyệt Chiêu đánh trúng, đoạt lấy 1.05 điểm nội lực",
                params: { energySteal: 1.05, requireSpecialAttack: true }
            },
            {
                cost: 15000,
                requires: {
                    "playerStats.学识": { min: 125 },
                    "npcFavorability.M": { min: 65 }
                },
                effectDesc: "Khi Tuyệt Chiêu đánh trúng, đoạt lấy 1.26 điểm nội lực",
                params: { energySteal: 1.26, requireSpecialAttack: true }
            },
            {
                cost: 25000,
                requires: {
                    "playerStats.学识": { min: 185 },
                    "npcFavorability.M": { min: 80 }
                },
                effectDesc: "Khi Tuyệt Chiêu đánh trúng, đoạt lấy 1.5 điểm nội lực",
                params: { energySteal: 1.5, requireSpecialAttack: true }
            }
        ]
    },

    // ============================================================
    // 百草心经 —— 防御系 | onGather
    // 结算类型：非伤害型修正（非连续集气回血）
    // ============================================================
    bai_cao_xin_jing: {
        id: "bai_cao_xin_jing",
        name: "Bách Thảo Tâm Kinh",
        description: "Lộc Xuân Nhược tinh thông dược lý, khi điều tức dược tính bách thảo tự khắc lưu chuyển. Tụ Khí không liên tiếp sẽ thuận thế hồi phục thương thế.",
        category: "防御",
        memorySlots: 1,
        triggerTiming: "onGather",
        levels: [
            {
                cost: 1000,
                requires: { "npcFavorability.N": { min: 15 } },
                effectDesc: "Khi Tụ Khí không liên tiếp, hồi phục 1.5% Sinh Mệnh tối đa",
                params: { healRatio: 0.015, requireNonConsecutiveGather: true }
            },
            {
                cost: 1500,
                requires: {
                    "playerStats.学识": { min: 25 },
                    "npcFavorability.N": { min: 30 }
                },
                effectDesc: "Khi Tụ Khí không liên tiếp, hồi phục 2.5% Sinh Mệnh tối đa",
                params: { healRatio: 0.025, requireNonConsecutiveGather: true }
            },
            {
                cost: 2500,
                requires: {
                    "playerStats.学识": { min: 55 },
                    "npcFavorability.N": { min: 45 }
                },
                effectDesc: "Khi Tụ Khí không liên tiếp, hồi phục 3.5% Sinh Mệnh tối đa",
                params: { healRatio: 0.035, requireNonConsecutiveGather: true }
            },
            {
                cost: 4000,
                requires: {
                    "playerStats.学识": { min: 100 },
                    "npcFavorability.N": { min: 60 }
                },
                effectDesc: "Khi Tụ Khí không liên tiếp, hồi phục 4.25% Sinh Mệnh tối đa",
                params: { healRatio: 0.0425, requireNonConsecutiveGather: true }
            },
            {
                cost: 6000,
                requires: {
                    "playerStats.学识": { min: 160 },
                    "npcFavorability.N": { min: 75 }
                },
                effectDesc: "Khi Tụ Khí không liên tiếp, hồi phục 5% Sinh Mệnh tối đa",
                params: { healRatio: 0.05, requireNonConsecutiveGather: true }
            }
        ]
    }

};
