/**
 * item-list.js - 道具列表配置
 *
 * 将 item_list 从 game-config.js 中拆分出来，供其他模块复用。
 */

const item_list = {
    "小麦种子": {
        "displayName": "Hạt Giống Tiểu Mạch",
        "描述": "Hạt giống tiểu mạch, có thể đem gieo trồng ngoài ruộng",
        "可交易": true,
        "买入价格": 75,
        "稀有度": 1, // 买入价低，常见
        "卖出价格": 37,
        "可使用": false,
                "影响属性": {},
        "可装备": false,
        "装备类型": null,
                "装备属性": {}
    },
    "茄子种子": {
        "displayName": "Hạt Giống Cà Tím",
        "描述": "Hạt giống cà tím, có thể đem gieo trồng ngoài ruộng",
        "可交易": true,
        "买入价格": 115,
        "稀有度": 1, // 买入价低，常见
        "卖出价格": 57,
        "可使用": false,
                "影响属性": {},
        "可装备": false,
        "装备类型": null,
                "装备属性": {}
    },
    "甜瓜种子": {
        "displayName": "Hạt Giống Dưa Ngọt",
        "描述": "Hạt giống dưa ngọt, có thể đem gieo trồng ngoài ruộng",
        "可交易": true,
        "买入价格": 165,
        "稀有度": 1, // 买入价低，常见
        "卖出价格": 82,
        "可使用": false,
                "影响属性": {},
        "可装备": false,
        "装备类型": null,
                "装备属性": {}
    },
    "甘蔗种子": {
        "displayName": "Hạt Giống Mía Ngọt",
        "描述": "Hạt giống mía ngọt, có thể đem gieo trồng ngoài ruộng",
        "可交易": true,
        "买入价格": 240,
        "稀有度": 1, // 买入价略高，较常见
        "卖出价格": 120,
        "可使用": false,
                "影响属性": {},
        "可装备": false,
        "装备类型": null,
                "装备属性": {}
    },
    "胡饼": {
      "displayName": "Hồ Bính",
      "描述": "Bánh nướng phong vị Tây Vực, giòn thơm ngon miệng, tiện mang theo bên mình",
      "可交易": true,
      "买入价格": 500,
            "稀有度": 2, // 买入价较低，常见
      "卖出价格": 250,
      "可使用": true,
            "影响属性": {
                    "playerMood": 20
            },
      "可装备": false,
      "装备类型": null,
            "装备属性": {}
    },
    "桂花糕": {
        "displayName": "Bánh Quế Hoa",
        "描述": "Món điểm tâm tinh xảo thoảng hương hoa quế, thanh ngọt sảng khoái, được rất nhiều nữ đệ tử ưa thích",
        "可交易": true,
        "买入价格": 800,
        "稀有度": 2, // 买入价偏低，略稀有
        "卖出价格": 400,
        "可使用": true,
                "影响属性": {
                        "playerMood": 40
                },
        "可装备": false,
        "装备类型": null,
                "装备属性": {}
    },
    "烤羊腿": {
        "displayName": "Đùi Cừu Nướng",
        "描述": "Đùi cừu nướng do An Mộ đặc chế, hương thơm ngào ngạt, khiến người thèm nhỏ dãi",
        "可交易": true,
        "买入价格": 1500,
        "稀有度": 3, // 买入价中等，普通稀有
        "卖出价格": 750,
        "可使用": true,
                "影响属性": {
                        "playerMood": 100
                },
        "可装备": false,
        "装备类型": null,
                "装备属性": {}
    },
    "制式铁剑": {
      "displayName": "Chế Thức Thiết Kiếm",
      "描述": "Thanh thiết kiếm do Thiên Sơn Phái phát thống nhất cho đệ tử lúc nhập môn, tuy bình thường chẳng có gì nổi bật nhưng cũng là khởi điểm kiếm đạo của ngươi",
      "可交易": true,
      "买入价格": 1500,
            "稀有度": 3, // 买入价中等，普通稀有
      "卖出价格": 750,
      "可使用": false,
            "影响属性": {},
      "可装备": true,
      "装备类型": "武器",
            "装备属性": {
                    "攻击力": 10
            }
    },
    "精钢长剑": {
        "displayName": "Tinh Cang Trường Kiếm",
        "描述": "Thanh trường kiếm do Thiết Tượng Phố Thiên Sơn dày công rèn đúc, sắc bén khác thường, là binh khí mà biết bao đệ tử hằng mong ước",
        "可交易": true,
        "买入价格": 5000,
        "稀有度": 5, // 买入价较高，稀有
        "卖出价格": 2500,
        "可使用": false,
                "影响属性": {},
        "可装备": true,
        "装备类型": "武器",
                "装备属性": {
                        "攻击力": 20
                }
    },
    "归义军长剑": {
        "displayName": "Quy Nghĩa Quân Trường Kiếm",
        "描述": "Rèn theo cổ pháp, dáng vẻ vẫn hệt như trăm năm trước, hình chế tuy đã cổ xưa nhưng uy lực chẳng hề suy giảm",
        "可交易": false,
        "买入价格": 9000,
        "稀有度": 7, // 买入价高，较稀有
        "卖出价格": 4500,
        "可使用": false,
                "影响属性": {},
        "可装备": true,
        "装备类型": "武器",
                "装备属性": {
                        "攻击力": 30
                }
      },
    "破军重剑": {
        "displayName": "Phá Quân Trọng Kiếm",
        "描述": "Trọng kiếm lưu truyền từ cựu doanh Quy Nghĩa Quân, thế nặng như sơn, chuyên dùng phá trận",
        "可交易": false,
        "买入价格": 9000,
        "稀有度": 7, // 等效3次加点（攻击力+10，穿甲+20）
        "卖出价格": 4500,
        "可使用": false,
        "影响属性": {},
        "可装备": true,
        "装备类型": "武器",
        "装备属性": {
            "攻击力": 10,
            "穿甲": 20
        }
    },
    "星陨枪": {
        "displayName": "Tinh Vẫn Thương",
        "描述": "Lấy vẫn thiết từ Đỉnh Bác Cách Đạt điểm tinh rèn thành, thương thế liên miên như sao băng",
        "可交易": false,
        "买入价格": 9000,
        "稀有度": 7, // 等效3次加点（攻击力+10，回转+0.1，暴击伤害+40）
        "卖出价格": 4500,
        "可使用": false,
        "影响属性": {},
        "可装备": true,
        "装备类型": "武器",
        "装备属性": {
            "攻击力": 10,
            "回转": 0.1,
            "暴击伤害": 40
        }
    },
    "玄铁破阵戟": {
        "displayName": "Huyền Thiết Phá Trận Kích",
        "描述": "Trường kích huyền thiết, giỏi phá kiên trận, kế thừa binh pháp của nghĩa quân",
        "可交易": true,
        "买入价格": 9000,
        "稀有度": 7, // 等效3次加点（攻击力+20，穿甲+10）
        "卖出价格": 4500,
        "可使用": false,
        "影响属性": {},
        "可装备": true,
        "装备类型": "武器",
        "装备属性": {
            "攻击力": 20,
            "穿甲": 10
        }
    },
    "雪岭寒锋刀": {
        "displayName": "Tuyết Lĩnh Hàn Phong Đao",
        "描述": "Tôi lưỡi bằng suối lạnh Tuyết Lĩnh, ánh đao tựa sương giá, nắm chắc tiên cơ",
        "可交易": true,
        "买入价格": 9000,
        "稀有度": 7, // 等效3次加点（攻击力+10，暴击率+15，穿甲+10）
        "卖出价格": 4500,
        "可使用": false,
        "影响属性": {},
        "可装备": true,
        "装备类型": "武器",
        "装备属性": {
            "攻击力": 10,
            "暴击率": 15,
            "穿甲": 10
        }
    },
    "云影细剑": {
        "displayName": "Vân Ảnh Tế Kiếm",
        "描述": "Thân kiếm mảnh nhẹ tựa bóng mây, lấy ý phiêu dật của kiếm pháp",
        "可交易": true,
        "买入价格": 9000,
        "稀有度": 7, // 等效3次加点（攻击力+10，暴击伤害+40）
        "卖出价格": 4500,
        "可使用": false,
        "影响属性": {},
        "可装备": true,
        "装备类型": "武器",
        "装备属性": {
            "攻击力": 10,
            "暴击伤害": 40
        }
    },
    "赤砂裂斧": {
        "displayName": "Xích Sa Liệt Phủ",
        "描述": "Chiến phủ khai quật từ cổ đạo Xích Sa, thế búa trầm mãnh, huyết khí cuộn trào",
        "可交易": false,
        "买入价格": 9000,
        "稀有度": 7, // 等效3次加点（攻击力+20，吸血+15）
        "卖出价格": 4500,
        "可使用": false,
        "影响属性": {},
        "可装备": true,
        "装备类型": "武器",
        "装备属性": {
            "攻击力": 20,
            "吸血": 15
        }
    },
    "玄霜破阵枪": {
        "displayName": "Huyền Sương Phá Trận Thương",
        "描述": "Tôi mũi nơi sương hàn giá rét, thương lộ lãnh tuấn, phá trận như tuyết lở",
        "可交易": true,
        "买入价格": 9000,
        "稀有度": 7, // 等效3次加点（攻击力+10，回转+0.1，穿甲+10）
        "卖出价格": 4500,
        "可使用": false,
        "影响属性": {},
        "可装备": true,
        "装备类型": "武器",
        "装备属性": {
            "攻击力": 10,
            "回转": 0.1,
            "穿甲": 10
        }
    },
    "雪鸿短剑": {
        "displayName": "Tuyết Hồng Đoản Kiếm",
        "描述": "Lấy tên từ chim hồng bay trên tuyết sơn, đoản kiếm nhẹ nhàng linh hoạt, liên kích thành thế",
        "可交易": true,
        "买入价格": 9000,
        "稀有度": 7, // 等效3次加点（攻击力+10，暴击率+15，回转+0.1）
        "卖出价格": 4500,
        "可使用": false,
        "影响属性": {},
        "可装备": true,
        "装备类型": "武器",
        "装备属性": {
            "攻击力": 10,
            "暴击率": 15,
            "回转": 0.1
        }
    },
    "暮云长镰": {
        "displayName": "Mộ Vân Trường Liêm",
        "描述": "Đúc theo dáng mây chiều đè núi, thế liêm tựa màn đêm, thu gặt sinh cơ",
        "可交易": false,
        "买入价格": 9000,
        "稀有度": 7, // 等效3次加点（攻击力+10，吸血+30）
        "卖出价格": 4500,
        "可使用": false,
        "影响属性": {},
        "可装备": true,
        "装备类型": "武器",
        "装备属性": {
            "攻击力": 10,
            "吸血": 30
        }
    },
    "赤虹对剑": {
        "displayName": "Xích Hồng Đối Kiếm",
        "描述": "Song kiếm ánh sắc cầu vồng đỏ rực, chiêu chiêu kiến huyết",
        "可交易": true,
        "买入价格": 9000,
        "稀有度": 7, // 等效3次加点（攻击力+10，暴击率+15，暴击伤害+20）
        "卖出价格": 4500,
        "可使用": false,
        "影响属性": {},
        "可装备": true,
        "装备类型": "武器",
        "装备属性": {
            "攻击力": 10,
            "暴击率": 15,
            "暴击伤害": 20
        }
    },
    "沧溟潮枪": {
        "displayName": "Thương Minh Triều Thương",
        "描述": "Mô phỏng tiếng triều nơi đại mạc Hà Tây mà đúc, thương thế như sóng triều, phá thế liên miên",
        "可交易": true,
        "买入价格": 9000,
        "稀有度": 7, // 等效3次加点（攻击力+10，穿甲+10，暴击伤害+20）
        "卖出价格": 4500,
        "可使用": false,
        "影响属性": {},
        "可装备": true,
        "装备类型": "武器",
        "装备属性": {
            "攻击力": 10,
            "穿甲": 10,
            "暴击伤害": 20
        }
    },
    "断流阔刃": {
        "displayName": "Đoạn Lưu Khoát Nhận",
        "描述": "Lưỡi đao bản rộng như thế cắt đứt dòng chảy, áp trận phá địch",
        "可交易": false,
        "买入价格": 9000,
        "稀有度": 7, // 等效3次加点（攻击力+20，暴击伤害+20）
        "卖出价格": 4500,
        "可使用": false,
        "影响属性": {},
        "可装备": true,
        "装备类型": "武器",
        "装备属性": {
            "攻击力": 20,
            "暴击伤害": 20
        }
    },
    "逐月锋": {
        "displayName": "Trục Nguyệt Phong",
        "描述": "Mũi nhọn đuổi trăng, từng bước ép sát",
        "可交易": true,
        "买入价格": 9000,
        "稀有度": 7, // 等效3次加点（攻击力+10，回转+0.1，吸血+15）
        "卖出价格": 4500,
        "可使用": false,
        "影响属性": {},
        "可装备": true,
        "装备类型": "武器",
        "装备属性": {
            "攻击力": 10,
            "回转": 0.1,
            "吸血": 15
        }
    },
    "寒霜长锋": {
        "displayName": "Hàn Sương Trường Phong",
        "描述": "Sương lạnh ngưng kết nơi lưỡi kiếm, chiêu chiêu đoạt mạng",
        "可交易": true,
        "买入价格": 9000,
        "稀有度": 7, // 等效3次加点（攻击力+20，暴击率+15）
        "卖出价格": 4500,
        "可使用": false,
        "影响属性": {},
        "可装备": true,
        "装备类型": "武器",
        "装备属性": {
            "攻击力": 20,
            "暴击率": 15
        }
    },
    "逐风长剑": {
        "displayName": "Trục Phong Trường Kiếm",
        "描述": "Kiếm đi theo gió, liên chiêu khoái ý",
        "可交易": true,
        "买入价格": 9000,
        "稀有度": 7, // 等效3次加点（攻击力+20，回转+0.1）
        "卖出价格": 4500,
        "可使用": false,
        "影响属性": {},
        "可装备": true,
        "装备类型": "武器",
        "装备属性": {
            "攻击力": 20,
            "回转": 0.1
        }
    },
    "赤影短刃": {
        "displayName": "Xích Ảnh Đoản Nhận",
        "描述": "Đoản nhận tựa bóng ma, thấy máu càng thấm sâu",
        "可交易": true,
        "买入价格": 9000,
        "稀有度": 7, // 等效3次加点（攻击力+10，暴击率+15，吸血+15）
        "卖出价格": 4500,
        "可使用": false,
        "影响属性": {},
        "可装备": true,
        "装备类型": "武器",
        "装备属性": {
            "攻击力": 10,
            "暴击率": 15,
            "吸血": 15
        }
    },
    "血潮长刀": {
        "displayName": "Huyết Triều Trường Đao",
        "描述": "Đao thế như sóng triều, huyết khí cuộn trào",
        "可交易": false,
        "买入价格": 9000,
        "稀有度": 7, // 等效3次加点（攻击力+10，暴击伤害+20，吸血+15）
        "卖出价格": 4500,
        "可使用": false,
        "影响属性": {},
        "可装备": true,
        "装备类型": "武器",
        "装备属性": {
            "攻击力": 10,
            "暴击伤害": 20,
            "吸血": 15
        }
    },
    "裂风长枪": {
        "displayName": "Liệt Phong Trường Thương",
        "描述": "Thương thế xé gió, liên chiêu bất tuyệt",
        "可交易": true,
        "买入价格": 9000,
        "稀有度": 7, // 等效3次加点（攻击力+10，暴击伤害+20，回转+0.1）
        "卖出价格": 4500,
        "可使用": false,
        "影响属性": {},
        "可装备": true,
        "装备类型": "武器",
        "装备属性": {
            "攻击力": 10,
            "暴击伤害": 20,
            "回转": 0.1
        }
    },
    "破甲重槌": {
        "displayName": "Phá Giáp Trọng Chùy",
        "描述": "Trọng chùy khai sơn, thế tựa phá giáp",
        "可交易": false,
        "买入价格": 9000,
        "稀有度": 7, // 等效3次加点（攻击力+10，穿甲+10，吸血+15）
        "卖出价格": 4500,
        "可使用": false,
        "影响属性": {},
        "可装备": true,
        "装备类型": "武器",
        "装备属性": {
            "攻击力": 10,
            "穿甲": 10,
            "吸血": 15
        }
    },
    "霜月长刃": {
        "displayName": "Sương Nguyệt Trường Nhận",
        "描述": "Ánh đao tựa trăng thu, hàn khí bức người",
        "可交易": true,
        "买入价格": 9000,
        "稀有度": 7, // 等效4次加点（攻击力+10，穿甲+20，暴击率+15）
        "卖出价格": 4500,
        "可使用": false,
        "影响属性": {},
        "可装备": true,
        "装备类型": "武器",
        "装备属性": {
            "攻击力": 10,
            "穿甲": 20,
            "暴击率": 15
        }
    },
    "夺魄钩镰": {
        "displayName": "Đoạt Phách Câu Liêm",
        "描述": "Thế câu liêm lăng lệ, vết thương khó cầm",
        "可交易": false,
        "买入价格": 9000,
        "稀有度": 7, // 等效4次加点（攻击力+10，暴击伤害+40，穿甲+10）
        "卖出价格": 4500,
        "可使用": false,
        "影响属性": {},
        "可装备": true,
        "装备类型": "武器",
        "装备属性": {
            "攻击力": 10,
            "暴击伤害": 40,
            "穿甲": 10
        }
    },
    "龙吟长剑": {
        "displayName": "Long Ngâm Trường Kiếm",
        "描述": "Tiếng kiếm ngân như rồng gầm, sát khí lẫm liệt",
        "可交易": true,
        "买入价格": 9000,
        "稀有度": 7, // 等效4次加点（攻击力+10，暴击伤害+40，暴击率+15）
        "卖出价格": 4500,
        "可使用": false,
        "影响属性": {},
        "可装备": true,
        "装备类型": "武器",
        "装备属性": {
            "攻击力": 10,
            "暴击伤害": 40,
            "暴击率": 15
        }
    },
    "断海巨刃": {
        "displayName": "Đoạn Hải Cự Nhận",
        "描述": "Cự nhận rẽ sóng, thế như cắt biển",
        "可交易": false,
        "买入价格": 9000,
        "稀有度": 7, // 等效4次加点（攻击力+10，穿甲+20，吸血+15）
        "卖出价格": 4500,
        "可使用": false,
        "影响属性": {},
        "可装备": true,
        "装备类型": "武器",
        "装备属性": {
            "攻击力": 10,
            "穿甲": 20,
            "吸血": 15
        }
    },
    "普通弟子服": {
      "displayName": "Đệ Tử Phục Thường",
      "描述": "Y phục đệ tử do Thiên Sơn Phái phát thống nhất khi nhập môn",
      "可交易": true,
      "买入价格": 1500,
            "稀有度": 3, // 买入价中等，普通稀有
      "卖出价格": 750,
      "可使用": false,
            "影响属性": {},
      "可装备": true,
      "装备类型": "防具",
            "装备属性": {
                    "生命值": 25
            }
    },
    "铁环软锁甲": {
        "displayName": "Thiết Hoàn Nhuyễn Tỏa Giáp",
        "描述": "Áo giáp lưới cải tiến do Thiết Tượng Phố rèn đúc, dùng công nghệ đặc biệt khiến các vòng sắt đan khít mềm mại, ôm sát thân mà chẳng vướng víu hoạt động",
        "可交易": true,
        "买入价格": 5000,
        "稀有度": 5, // 买入价较高，稀有
        "卖出价格": 2500,
        "可使用": false,
                "影响属性": {},
        "可装备": true,
        "装备类型": "防具",
                "装备属性": {
                        "生命值": 50
                }
      },
    "云纹硬皮甲": {
        "displayName": "Vân Văn Ngạnh Bì Giáp",
        "描述": "Giáp da cứng dày dặn bền bỉ, dập chỉ vân mây tiện bề vá sửa",
        "可交易": true,
        "买入价格": 9000,
        "稀有度": 7, // 等效3次加点（生命值+75）
        "卖出价格": 4500,
        "可使用": false,
        "影响属性": {},
        "可装备": true,
        "装备类型": "防具",
        "装备属性": {
            "生命值": 75
        }
    },
    "巡山轻铠": {
        "displayName": "Tuần Sơn Khinh Khải",
        "描述": "Nhẹ nhàng vừa vặn, tiện cho việc tuần sơn đi lại mà vẫn hộ vệ yếu hại",
        "可交易": true,
        "买入价格": 9000,
        "稀有度": 7, // 等效3次加点（生命值+50，格挡+10）
        "卖出价格": 4500,
        "可使用": false,
        "影响属性": {},
        "可装备": true,
        "装备类型": "防具",
        "装备属性": {
            "生命值": 50,
            "格挡": 10
        }
    },
    "砂岩护甲": {
        "displayName": "Sa Nham Hộ Giáp",
        "描述": "Phiến giáp thô ráp như đá sa thạch, khi trúng đòn càng dễ phản chấn",
        "可交易": true,
        "买入价格": 9000,
        "稀有度": 7, // 等效3次加点（生命值+50，反伤+15）
        "卖出价格": 4500,
        "可使用": false,
        "影响属性": {},
        "可装备": true,
        "装备类型": "防具",
        "装备属性": {
            "生命值": 50,
            "反伤": 15
        }
    },
    "寒绫护衣": {
        "displayName": "Hàn Lăng Hộ Y",
        "描述": "Lụa lót nhiều lớp, mỏng nhẹ mà vững chãi, tiện thu thế xoay chuyển",
        "可交易": true,
        "买入价格": 9000,
        "稀有度": 7, // 等效3次加点（生命值+50，回转+0.1）
        "卖出价格": 4500,
        "可使用": false,
        "影响属性": {},
        "可装备": true,
        "装备类型": "防具",
        "装备属性": {
            "生命值": 50,
            "回转": 0.1
        }
    },
    "戍边重铠": {
        "displayName": "Thú Biên Trọng Khải",
        "描述": "Phiến giáp gia dày, khi giữ tuyến càng dễ đứng vững bộ vị",
        "可交易": false,
        "买入价格": 9000,
        "稀有度": 7, // 等效3次加点（生命值+25，格挡+20）
        "卖出价格": 4500,
        "可使用": false,
        "影响属性": {},
        "可装备": true,
        "装备类型": "防具",
        "装备属性": {
            "生命值": 25,
            "格挡": 20
        }
    },
    "铁鳞护衫": {
        "displayName": "Thiết Lân Hộ Sam",
        "描述": "Vảy sắt nhỏ đan xếp khít khao, khi bị đánh càng dễ hồi chấn",
        "可交易": false,
        "买入价格": 9000,
        "稀有度": 7, // 等效3次加点（生命值+25，反伤+30）
        "卖出价格": 4500,
        "可使用": false,
        "影响属性": {},
        "可装备": true,
        "装备类型": "防具",
        "装备属性": {
            "生命值": 25,
            "反伤": 30
        }
    },
    "游风短甲": {
        "displayName": "Du Phong Đoản Giáp",
        "描述": "Đoản giáp nhẹ gọn, bước chân xoay chuyển mau lẹ hơn",
        "可交易": true,
        "买入价格": 9000,
        "稀有度": 7, // 等效3次加点（生命值+25，回转+0.2）
        "卖出价格": 4500,
        "可使用": false,
        "影响属性": {},
        "可装备": true,
        "装备类型": "防具",
        "装备属性": {
            "生命值": 25,
            "回转": 0.2
        }
    },
    "行旅护衣": {
        "displayName": "Hành Lữ Hộ Y",
        "描述": "Hộ y thường mang khi du hành, vừa phòng hộ vừa cơ động",
        "可交易": true,
        "买入价格": 9000,
        "稀有度": 7, // 等效3次加点（生命值+25，格挡+10，回转+0.1）
        "卖出价格": 4500,
        "可使用": false,
        "影响属性": {},
        "可装备": true,
        "装备类型": "防具",
        "装备属性": {
            "生命值": 25,
            "格挡": 10,
            "回转": 0.1
        }
    },
    // 根骨类饰品
    "血玉护符": {
        "displayName": "Huyết Ngọc Hộ Phù",
        "描述": "Bùa hộ thân chạm khắc từ huyết ngọc Tây Vực, đeo vào giúp cường kiện thể phách",
        "可交易": true,
        "买入价格": 8000,
        "稀有度": 5, // 买入价高，较稀有
        "卖出价格": 4000,
        "可使用": false,
                "影响属性": {},
        "可装备": true,
        "装备类型": "饰品",
                "装备属性": {
                        "根骨": 2
                }
      },
    "青铜力士环": {
        "displayName": "Thanh Đồng Lực Sĩ Hoàn",
        "描述": "Vòng tay đúc bằng đồng xanh phỏng cổ, trên mặt khắc họa hình lực sĩ",
        "可交易": true,
        "买入价格": 12000,
        "稀有度": 6, // 买入价高，较稀有
        "卖出价格": 6000,
        "可使用": false,
        "影响属性": {},
        "可装备": true,
        "装备类型": "饰品",
        "装备属性": {
            "根骨": 3
        }
    },
    "千年龟甲坠": {
        "displayName": "Thiên Niên Quy Giáp Trụy",
        "描述": "Chế tác từ mai rùa ngàn năm tuổi, ẩn chứa sinh khí trường thọ",
        "可交易": true,
        "买入价格": 18000,
        "稀有度": 7, // 买入价很高，稀有
        "卖出价格": 9000,
        "可使用": false,
        "影响属性": {},
        "可装备": true,
        "装备类型": "饰品",
        "装备属性": {
            "根骨": 4
        }
    },
    "凤血石戒指": {
        "displayName": "Phượng Huyết Thạch Giới Chỉ",
        "描述": "Viên ngọc tương truyền do máu phượng hoàng hóa thành, có thể cải tạo thể chất",
        "可交易": false,
        "买入价格": 25000,
        "稀有度": 8, // 买入价极高，非常稀有
        "卖出价格": 12500,
        "可使用": false,
        "影响属性": {},
        "可装备": true,
        "装备类型": "饰品",
        "装备属性": {
            "根骨": 5
        }
    },
    // 悟性类饰品
    "静心玉扇坠": {
        "displayName": "Tĩnh Tâm Ngọc Phiến Trụy",
        "描述": "Mặt ngọc hình quạt nhỏ nhắn, giúp tĩnh tâm ngộ đạo",
        "可交易": true,
        "买入价格": 8000,
        "稀有度": 5, // 买入价高，较稀有
        "卖出价格": 4000,
        "可使用": false,
        "影响属性": {},
        "可装备": true,
        "装备类型": "饰品",
        "装备属性": {
            "悟性": 2
        }
    },
    "菩提子手串": {
        "displayName": "Bồ Đề Tử Thủ Xuyến",
        "描述": "Kết thành từ một trăm lẻ tám hạt bồ đề, trợ giúp khai ngộ",
        "可交易": true,
        "买入价格": 12000,
        "稀有度": 6, // 买入价高，较稀有
        "卖出价格": 6000,
        "可使用": false,
        "影响属性": {},
        "可装备": true,
        "装备类型": "饰品",
        "装备属性": {
            "悟性": 3
        }
    },
    "灵犀玉佩": {
        "displayName": "Linh Tê Ngọc Bội",
        "描述": "Tâm hữu linh tê nhất điểm thông, khối ngọc này có thể khai thông tâm trí",
        "可交易": true,
        "买入价格": 18000,
        "稀有度": 7, // 买入价很高，稀有
        "卖出价格": 9000,
        "可使用": false,
        "影响属性": {},
        "可装备": true,
        "装备类型": "饰品",
        "装备属性": {
            "悟性": 4
        }
    },
    "星罗盘坠": {
        "displayName": "Tinh La Bàn Trụy",
        "描述": "Bản thu nhỏ của đĩa xem sao lưu truyền từ Tư Thiên Giám, ẩn chứa huyền cơ trời đất",
        "可交易": false,
        "买入价格": 25000,
        "稀有度": 8, // 买入价极高，非常稀有
        "卖出价格": 12500,
        "可使用": false,
        "影响属性": {},
        "可装备": true,
        "装备类型": "饰品",
        "装备属性": {
            "悟性": 5
        }
    },
    // 心性类饰品
    "凝神香囊": {
        "displayName": "Ngưng Thần Hương Nang",
        "描述": "Túi gấm đựng hương liệu an thần, khiến lòng người bình hòa thư thái",
        "可交易": true,
        "买入价格": 8000,
        "稀有度": 5, // 买入价高，较稀有
        "卖出价格": 4000,
        "可使用": false,
        "影响属性": {},
        "可装备": true,
        "装备类型": "饰品",
        "装备属性": {
            "心性": 2
        }
    },
    "定心铜钟": {
        "displayName": "Định Tâm Đồng Chung",
        "描述": "Chuông đồng nhỏ đeo bên mình, thanh âm trong trẻo giúp định tâm thần",
        "可交易": true,
        "买入价格": 12000,
        "稀有度": 6, // 买入价高，较稀有
        "卖出价格": 6000,
        "可使用": false,
        "影响属性": {},
        "可装备": true,
        "装备类型": "饰品",
        "装备属性": {
            "心性": 3
        }
    },
    "净心琉璃珠": {
        "displayName": "Tịnh Tâm Lưu Ly Châu",
        "描述": "Chuỗi niệm châu chế từ lưu ly thất bảo, gột rửa tâm linh",
        "可交易": true,
        "买入价格": 18000,
        "稀有度": 7, // 买入价很高，稀有
        "卖出价格": 9000,
        "可使用": false,
        "影响属性": {},
        "可装备": true,
        "装备类型": "饰品",
        "装备属性": {
            "心性": 4
        }
    },
    "归义军虎符": {
        "displayName": "Quy Nghĩa Quân Hổ Phù",
        "描述": "Tín vật quân đội truyền từ cuối đời Đường đến nay, gửi gắm niềm tin thủ hộ bách tính",
        "可交易": false,
        "买入价格": 25000,
        "稀有度": 8, // 买入价极高，非常稀有
        "卖出价格": 12500,
        "可使用": false,
        "影响属性": {},
        "可装备": true,
        "装备类型": "饰品",
        "装备属性": {
            "心性": 5
        }
    },
    
    // 魅力类饰品
    "碧玉发钗": {
        "displayName": "Bích Ngọc Phát Thoa",
        "描述": "Trâm cài tóc bằng bích ngọc tinh mỹ, tôn thêm vài phần phong thái",
        "可交易": true,
        "买入价格": 8000,
        "稀有度": 5, // 买入价高，较稀有
        "卖出价格": 4000,
        "可使用": false,
        "影响属性": {},
        "可装备": true,
        "装备类型": "饰品",
        "装备属性": {
            "魅力": 2
        }
    },
    "流光腰坠": {
        "displayName": "Lưu Quang Yêu Trụy",
        "描述": "Viên bảo thạch kỳ diệu biến đổi sắc màu theo ánh sáng",
        "可交易": true,
        "买入价格": 12000,
        "稀有度": 6, // 买入价高，较稀有
        "卖出价格": 6000,
        "可使用": false,
        "影响属性": {},
        "可装备": true,
        "装备类型": "饰品",
        "装备属性": {
            "魅力": 3
        }
    },
    "凤翎耳坠": {
        "displayName": "Phượng Linh Nhĩ Trụy",
        "描述": "Hoa tai làm từ lông chim quý, rực rỡ chói ngời",
        "可交易": true,
        "买入价格": 18000,
        "稀有度": 7, // 买入价很高，稀有
        "卖出价格": 9000,
        "可使用": false,
        "影响属性": {},
        "可装备": true,
        "装备类型": "饰品",
        "装备属性": {
            "魅力": 4
        }
    },
    "明月珠冠": {
        "displayName": "Minh Nguyệt Châu Quan",
        "描述": "Viên dạ minh châu khảm trên mũ phát quan đến từ ngoài vạn dặm, dẫu giữa ban ngày vẫn tỏa ánh sáng dịu dàng",
        "可交易": false,
        "买入价格": 25000,
        "稀有度": 8, // 买入价极高，非常稀有
        "卖出价格": 12500,
        "可使用": false,
        "影响属性": {},
        "可装备": true,
        "装备类型": "饰品",
        "装备属性": {
            "魅力": 5
        }
    },
    "听雨细佩": {
        "displayName": "Thính Vũ Tế Bội",
        "描述": "Mưa phùn thấm vật, tâm tự tự khắc an nhiên",
        "可交易": true,
        "买入价格": 8000,
        "稀有度": 5, // 等效1次加点（暴击率+15）
        "卖出价格": 4000,
        "可使用": false,
        "影响属性": {},
        "可装备": true,
        "装备类型": "饰品",
        "装备属性": {
            "暴击率": 15
        }
    },
    "折竹短坠": {
        "displayName": "Chiết Trúc Đoản Trụy",
        "描述": "Tật phong kình thảo, xuất thủ dứt khoát",
        "可交易": true,
        "买入价格": 8000,
        "稀有度": 5, // 等效1次加点（暴击伤害+20）
        "卖出价格": 4000,
        "可使用": false,
        "影响属性": {},
        "可装备": true,
        "装备类型": "饰品",
        "装备属性": {
            "暴击伤害": 20
        }
    },
    "寒沙指环": {
        "displayName": "Hàn Sa Chỉ Hoàn",
        "描述": "Cát mịn bọc nhẫn, mài giũa thành mũi nhọn",
        "可交易": true,
        "买入价格": 8000,
        "稀有度": 5, // 等效1次加点（穿甲+10）
        "卖出价格": 4000,
        "可使用": false,
        "影响属性": {},
        "可装备": true,
        "装备类型": "饰品",
        "装备属性": {
            "穿甲": 10
        }
    },
    "墨纹护扣": {
        "displayName": "Mặc Văn Hộ Khấu",
        "描述": "Chẳng đổi hình dáng, vững tựa bàn thạch",
        "可交易": true,
        "买入价格": 8000,
        "稀有度": 5, // 等效1次加点（格挡+10）
        "卖出价格": 4000,
        "可使用": false,
        "影响属性": {},
        "可装备": true,
        "装备类型": "饰品",
        "装备属性": {
            "格挡": 10
        }
    },
    "清泉佩石": {
        "displayName": "Thanh Tuyền Bội Thạch",
        "描述": "Suối đá nương nhau, dòng nước vô tranh",
        "可交易": true,
        "买入价格": 8000,
        "稀有度": 5, // 等效1次加点（吸血+15）
        "卖出价格": 4000,
        "可使用": false,
        "影响属性": {},
        "可装备": true,
        "装备类型": "饰品",
        "装备属性": {
            "吸血": 15
        }
    },
    "赤瓷护环": {
        "displayName": "Xích Từ Hộ Hoàn",
        "描述": "Lửa nung chẳng nứt, lấy nhu khắc cương",
        "可交易": true,
        "买入价格": 8000,
        "稀有度": 5, // 等效1次加点（反伤+15）
        "卖出价格": 4000,
        "可使用": false,
        "影响属性": {},
        "可装备": true,
        "装备类型": "饰品",
        "装备属性": {
            "反伤": 15
        }
    },
    "回云坠": {
        "displayName": "Hồi Vân Trụy",
        "描述": "Mây nổi rồi tan, hành chỉ hữu độ",
        "可交易": true,
        "买入价格": 8000,
        "稀有度": 5, // 等效1次加点（回转+0.1）
        "卖出价格": 4000,
        "可使用": false,
        "影响属性": {},
        "可装备": true,
        "装备类型": "饰品",
        "装备属性": {
            "回转": 0.1
        }
    },
    "暮潮玉扣": {
        "displayName": "Mộ Triều Ngọc Khấu",
        "描述": "Triều lên triều xuống, nhất kích trúng đích",
        "可交易": true,
        "买入价格": 18000,
        "稀有度": 7, // 等效2次加点（暴击率+30）
        "卖出价格": 9000,
        "可使用": false,
        "影响属性": {},
        "可装备": true,
        "装备类型": "饰品",
        "装备属性": {
            "暴击率": 30
        }
    },
    "松影玉佩": {
        "displayName": "Tùng Ảnh Ngọc Bội",
        "描述": "Bóng tùng bất động, nhất kích tất phá",
        "可交易": true,
        "买入价格": 18000,
        "稀有度": 7, // 等效2次加点（暴击伤害+40）
        "卖出价格": 9000,
        "可使用": false,
        "影响属性": {},
        "可装备": true,
        "装备类型": "饰品",
        "装备属性": {
            "暴击伤害": 40
        }
    },
    "磨砺铜环": {
        "displayName": "Ma Lệ Đồng Hoàn",
        "描述": "Vòng đồng mài giũa lâu ngày, bách luyện thành thép",
        "可交易": true,
        "买入价格": 18000,
        "稀有度": 7, // 等效2次加点（穿甲+20）
        "卖出价格": 9000,
        "可使用": false,
        "影响属性": {},
        "可装备": true,
        "装备类型": "饰品",
        "装备属性": {
            "穿甲": 20
        }
    },
    "石桥护扣": {
        "displayName": "Thạch Kiều Hộ Khấu",
        "描述": "Đá cầu gánh nặng, dĩ thủ vi tiến",
        "可交易": true,
        "买入价格": 18000,
        "稀有度": 7, // 等效2次加点（格挡+20）
        "卖出价格": 9000,
        "可使用": false,
        "影响属性": {},
        "可装备": true,
        "装备类型": "饰品",
        "装备属性": {
            "格挡": 20
        }
    },
    "素泉玉简": {
        "displayName": "Tố Tuyền Ngọc Giản",
        "描述": "Sinh cơ bất tức, nhuận vật vô thanh",
        "可交易": true,
        "买入价格": 18000,
        "稀有度": 7, // 等效2次加点（吸血+30）
        "卖出价格": 9000,
        "可使用": false,
        "影响属性": {},
        "可装备": true,
        "装备类型": "饰品",
        "装备属性": {
            "吸血": 30
        }
    },
    "回锋铁扣": {
        "displayName": "Hồi Phong Thiết Khấu",
        "描述": "Khấu sắt hồi mũi, tá lực đả lực",
        "可交易": true,
        "买入价格": 18000,
        "稀有度": 7, // 等效2次加点（反伤+30）
        "卖出价格": 9000,
        "可使用": false,
        "影响属性": {},
        "可装备": true,
        "装备类型": "饰品",
        "装备属性": {
            "反伤": 30
        }
    },
    "回谷坠": {
        "displayName": "Hồi Cốc Trụy",
        "描述": "Hang vang vọng xa, xoay chuyển hữu trí",
        "可交易": true,
        "买入价格": 18000,
        "稀有度": 7, // 等效2次加点（回转+0.2）
        "卖出价格": 9000,
        "可使用": false,
        "影响属性": {},
        "可装备": true,
        "装备类型": "饰品",
        "装备属性": {
            "回转": 0.2
        }
    },
    // 炼丹药材
    "丹参": {
        "displayName": "Đan Sâm",
        "描述": "Dược liệu trân quý, có thể dùng để luyện chế đan dược, giúp tăng cường Căn Cốt",
        "可交易": true,
        "买入价格": 500,
        "稀有度": 2, // 买入价较低，常见
        "卖出价格": 250,
        "可使用": false,
        "影响属性": {},
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "当归": {
        "displayName": "Đương Quy",
        "描述": "Dược liệu trân quý, có thể dùng để luyện chế đan dược, giúp tăng cường Ngộ Tính",
        "可交易": true,
        "买入价格": 500,
        "稀有度": 2, // 买入价较低，常见
        "卖出价格": 250,
        "可使用": false,
        "影响属性": {},
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "没药": {
        "displayName": "Một Dược",
        "描述": "Dược liệu trân quý, có thể dùng để luyện chế đan dược, giúp tăng cường Tâm Tính",
        "可交易": true,
        "买入价格": 500,
        "稀有度": 2, // 买入价较低，常见
        "卖出价格": 250,
        "可使用": false,
        "影响属性": {},
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "沉香": {
        "displayName": "Trầm Hương",
        "描述": "Dược liệu trân quý, có thể dùng để luyện chế đan dược, giúp tăng cường Mị Lực",
        "可交易": true,
        "买入价格": 500,
        "稀有度": 2, // 买入价较低，常见
        "卖出价格": 250,
        "可使用": false,
        "影响属性": {},
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    // 炼丹丹药
    "培元丹-根骨": {
        "displayName": "Bồi Nguyên Đan - Căn Cốt",
        "描述": "Bồi Nguyên Đan thu được khi luyện đan, uống vào có thể ôn dưỡng gân cốt",
        "可交易": true,
        "买入价格": 3000,
        "稀有度": 4, // 买入价中低，略稀有
        "卖出价格": 1500,
        "可使用": true,
        "影响属性": {
            "根骨": 1
        },
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "培元丹-悟性": {
        "displayName": "Bồi Nguyên Đan - Ngộ Tính",
        "描述": "Bồi Nguyên Đan thu được khi luyện đan, uống vào có thể ôn dưỡng tâm thần",
        "可交易": true,
        "买入价格": 3000,
        "稀有度": 4, // 买入价中低，略稀有
        "卖出价格": 1500,
        "可使用": true,
        "影响属性": {
            "悟性": 1
        },
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "培元丹-心性": {
        "displayName": "Bồi Nguyên Đan - Tâm Tính",
        "描述": "Bồi Nguyên Đan thu được khi luyện đan, uống vào có thể ôn dưỡng khí huyết",
        "可交易": true,
        "买入价格": 3000,
        "稀有度": 4, // 买入价中低，略稀有
        "卖出价格": 1500,
        "可使用": true,
        "影响属性": {
            "心性": 1
        },
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "培元丹-魅力": {
        "displayName": "Bồi Nguyên Đan - Mị Lực",
        "描述": "Bồi Nguyên Đan thu được khi luyện đan, uống vào có thể điều hòa khí tức",
        "可交易": true,
        "买入价格": 3000,
        "稀有度": 4, // 买入价中低，略稀有
        "卖出价格": 1500,
        "可使用": true,
        "影响属性": {
            "魅力": 1
        },
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "易筋丹-根骨": {
        "displayName": "Dịch Cân Đan - Căn Cốt",
        "描述": "Dịch Cân Đan thu được khi luyện đan, uống vào có thể tôi luyện gân cốt",
        "可交易": true,
        "买入价格": 8000,
        "稀有度": 6, // 买入价较高，较稀有
        "卖出价格": 4000,
        "可使用": true,
        "影响属性": {
            "根骨": 2
        },
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "易筋丹-悟性": {
        "displayName": "Dịch Cân Đan - Ngộ Tính",
        "描述": "Dịch Cân Đan thu được khi luyện đan, uống vào có thể thông đạt tâm trí",
        "可交易": true,
        "买入价格": 8000,
        "稀有度": 6, // 买入价较高，较稀有
        "卖出价格": 4000,
        "可使用": true,
        "影响属性": {
            "悟性": 2
        },
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "易筋丹-心性": {
        "displayName": "Dịch Cân Đan - Tâm Tính",
        "描述": "Dịch Cân Đan thu được khi luyện đan, uống vào có thể ngưng thần định chí",
        "可交易": true,
        "买入价格": 8000,
        "稀有度": 6, // 买入价较高，较稀有
        "卖出价格": 4000,
        "可使用": true,
        "影响属性": {
            "心性": 2
        },
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "易筋丹-魅力": {
        "displayName": "Dịch Cân Đan - Mị Lực",
        "描述": "Dịch Cân Đan thu được khi luyện đan, uống vào có thể điều tức dưỡng nhan",
        "可交易": true,
        "买入价格": 8000,
        "稀有度": 6, // 买入价较高，较稀有
        "卖出价格": 4000,
        "可使用": true,
        "影响属性": {
            "魅力": 2
        },
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "九转金丹-根骨": {
        "displayName": "Cửu Chuyển Kim Đan - Căn Cốt",
        "描述": "Cửu Chuyển Kim Đan thu được khi luyện đan, uống vào có thể thoát thai hoán cốt",
        "可交易": true,
        "买入价格": 20000,
        "稀有度": 8, // 买入价极高，非常稀有
        "卖出价格": 10000,
        "可使用": true,
        "影响属性": {
            "根骨": 3
        },
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "九转金丹-悟性": {
        "displayName": "Cửu Chuyển Kim Đan - Ngộ Tính",
        "描述": "Cửu Chuyển Kim Đan thu được khi luyện đan, uống vào có thể minh ngộ đại đạo",
        "可交易": true,
        "买入价格": 20000,
        "稀有度": 8, // 买入价极高，非常稀有
        "卖出价格": 10000,
        "可使用": true,
        "影响属性": {
            "悟性": 3
        },
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "九转金丹-心性": {
        "displayName": "Cửu Chuyển Kim Đan - Tâm Tính",
        "描述": "Cửu Chuyển Kim Đan thu được khi luyện đan, uống vào có thể tẩy luyện tâm tính",
        "可交易": true,
        "买入价格": 20000,
        "稀有度": 8, // 买入价极高，非常稀有
        "卖出价格": 10000,
        "可使用": true,
        "影响属性": {
            "心性": 3
        },
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "九转金丹-魅力": {
        "displayName": "Cửu Chuyển Kim Đan - Mị Lực",
        "描述": "Cửu Chuyển Kim Đan thu được khi luyện đan, uống vào có thể gột rửa khí chất thêm thanh khiết",
        "可交易": true,
        "买入价格": 20000,
        "稀有度": 8, // 买入价极高，非常稀有
        "卖出价格": 10000,
        "可使用": true,
        "影响属性": {
            "魅力": 3
        },
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "大力丸": {
        "displayName": "Đại Lực Hoàn",
        "描述": "Đan dược bình thường thu được khi luyện đan, uống vào giúp tăng cường sức lực trong chốc lát",
        "可交易": true,
        "买入价格": 1000,
        "稀有度": 3, // 买入价偏低，略稀有
        "卖出价格": 500,
        "可使用": false,
        "影响属性": {},
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "筋骨贴": {
        "displayName": "Cân Cốt Thiếp",
        "描述": "Đan dược bình thường thu được khi luyện đan, có thể trị liệu tổn thương gân cốt",
        "可交易": true,
        "买入价格": 1000,
        "稀有度": 3, // 买入价偏低，略稀有
        "卖出价格": 500,
        "可使用": false,
        "影响属性": {},
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "金疮药": {
        "displayName": "Kim Sang Dược",
        "描述": "Đan dược bình thường thu được khi luyện đan, có thể trị liệu ngoại thương",
        "可交易": true,
        "买入价格": 1000,
        "稀有度": 3, // 买入价偏低，略稀有
        "卖出价格": 500,
        "可使用": false,
        "影响属性": {},
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "霹雳丸": {
        "displayName": "Phích Lịch Hoàn",
        "描述": "Đan dược bình thường thu được khi luyện đan, có thể dùng làm ám khí ném ra",
        "可交易": true,
        "买入价格": 1000,
        "稀有度": 3, // 买入价偏低，略稀有
        "卖出价格": 500,
        "可使用": false,
        "影响属性": {},
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    // 杂项道具（世界观扩充）
    "麻布巾": {
        "displayName": "Khăn Vải Gai",
        "描述": "Dệt từ gai thô, dùng để lau mồ hôi lúc đi đường",
        "可交易": true,
        "买入价格": 80,
        "稀有度": 1, // 常见
        "卖出价格": 40,
        "可使用": false,
        "影响属性": {},
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "木碗": {
        "displayName": "Bát Gỗ",
        "描述": "Bát cơm làm bằng gỗ, bền chắc dễ dùng",
        "可交易": true,
        "买入价格": 90,
        "稀有度": 1, // 常见
        "卖出价格": 45,
        "可使用": false,
        "影响属性": {},
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "竹筷": {
        "displayName": "Đũa Tre",
        "描述": "Vót từ tre thành đôi, dùng trong bữa cơm thường nhật",
        "可交易": true,
        "买入价格": 80,
        "稀有度": 1, // 常见
        "卖出价格": 40,
        "可使用": false,
        "影响属性": {},
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "草鞋": {
        "displayName": "Giày Cỏ",
        "描述": "Giày cũ bện bằng cỏ, đi đường không đau chân",
        "可交易": true,
        "买入价格": 120,
        "稀有度": 1, // 常见
        "卖出价格": 60,
        "可使用": false,
        "影响属性": {},
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "旧斗笠": {
        "displayName": "Nón Mây Cũ",
        "描述": "Chiếc nón mây cũ, dùng che nắng chắn gió",
        "可交易": true,
        "买入价格": 150,
        "稀有度": 1, // 常见
        "卖出价格": 75,
        "可使用": false,
        "影响属性": {},
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "麻绳": {
        "displayName": "Dây Gai",
        "描述": "Một bó dây gai, dùng buộc đồ đạc hành lý",
        "可交易": true,
        "买入价格": 110,
        "稀有度": 1, // 常见
        "卖出价格": 55,
        "可使用": false,
        "影响属性": {},
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "粗盐包": {
        "displayName": "Túi Muối Thô",
        "描述": "Một túi muối thô, dùng nêm nếm khi nấu nướng",
        "可交易": true,
        "买入价格": 100,
        "稀有度": 1, // 常见
        "卖出价格": 50,
        "可使用": false,
        "影响属性": {},
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "茶叶末": {
        "displayName": "Trà Vụn",
        "描述": "Một túi trà vụn, pha uống giúp tỉnh táo tinh thần",
        "可交易": true,
        "买入价格": 140,
        "稀有度": 1, // 常见
        "卖出价格": 70,
        "可使用": false,
        "影响属性": {},
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "油灯芯": {
        "displayName": "Bấc Đèn Dầu",
        "描述": "Mấy sợi bấc đèn, dùng thắp sáng ban đêm",
        "可交易": true,
        "买入价格": 90,
        "稀有度": 1, // 常见
        "卖出价格": 45,
        "可使用": false,
        "影响属性": {},
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "竹篓": {
        "displayName": "Gùi Tre",
        "描述": "Gùi tre nhẹ gọn, dùng đựng vật phẩm mang theo bên lưng",
        "可交易": true,
        "买入价格": 180,
        "稀有度": 1, // 常见
        "卖出价格": 90,
        "可使用": false,
        "影响属性": {},
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "青瓷碗": {
        "displayName": "Bát Sứ Thanh Hoa",
        "描述": "Bát sứ xanh miệng mảnh, đựng canh nóng không bỏng tay",
        "可交易": true,
        "买入价格": 350,
        "稀有度": 2, // 略稀有
        "卖出价格": 175,
        "可使用": false,
        "影响属性": {},
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "细麻帕": {
        "displayName": "Khăn Vải Mịn",
        "描述": "Khăn vải gai dệt mịn, dùng rửa mặt lau tay",
        "可交易": true,
        "买入价格": 380,
        "稀有度": 2, // 略稀有
        "卖出价格": 190,
        "可使用": false,
        "影响属性": {},
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "铜扣腰带": {
        "displayName": "Thắt Lưng Khóa Đồng",
        "描述": "Đai lưng khóa đồng, đi lại gọn gàng lanh lợi",
        "可交易": true,
        "买入价格": 420,
        "稀有度": 2, // 略稀有
        "卖出价格": 210,
        "可使用": false,
        "影响属性": {},
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "油纸伞": {
        "displayName": "Ô Giấy Dầu",
        "描述": "Một chiếc ô giấy dầu, dùng khi đi đường ngày mưa",
        "可交易": true,
        "买入价格": 500,
        "稀有度": 2, // 略稀有
        "卖出价格": 250,
        "可使用": false,
        "影响属性": {},
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "纸墨套": {
        "displayName": "Bộ Giấy Mực",
        "描述": "Một bộ giấy mực, dùng ghi chép viết thư",
        "可交易": true,
        "买入价格": 460,
        "稀有度": 2, // 略稀有
        "卖出价格": 230,
        "可使用": false,
        "影响属性": {},
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "竹笛": {
        "displayName": "Sáo Trúc",
        "描述": "Ống sáo trúc nhỏ nhắn, lúc nhàn rỗi thổi chơi giải khuây",
        "可交易": true,
        "买入价格": 520,
        "稀有度": 2, // 略稀有
        "卖出价格": 260,
        "可使用": false,
        "影响属性": {},
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "驿站火折": {
        "displayName": "Ống Mồi Lửa Dịch Trạm",
        "描述": "Một ống mồi lửa, châm lửa đỡ tốn sức",
        "可交易": true,
        "买入价格": 480,
        "稀有度": 2, // 略稀有
        "卖出价格": 240,
        "可使用": false,
        "影响属性": {},
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "粗皮水囊": {
        "displayName": "Túi Nước Da Thô",
        "描述": "Túi da dày dặn bền bỉ, dùng đựng nước đi đường xa",
        "可交易": true,
        "买入价格": 600,
        "稀有度": 2, // 略稀有
        "卖出价格": 300,
        "可使用": false,
        "影响属性": {},
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "熟铁小刀": {
        "displayName": "Dao Nhỏ Thục Thiết",
        "描述": "Dao nhỏ rèn bằng sắt tôi, dùng cắt dây thái thịt",
        "可交易": true,
        "买入价格": 650,
        "稀有度": 2, // 略稀有
        "卖出价格": 325,
        "可使用": false,
        "影响属性": {},
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "线香束": {
        "displayName": "Bó Nhang Thẻ",
        "描述": "Một bó nhang thẻ, dùng tế bái hoặc châm đèn",
        "可交易": true,
        "买入价格": 400,
        "稀有度": 2, // 略稀有
        "卖出价格": 200,
        "可使用": false,
        "影响属性": {},
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "绸布包袱": {
        "displayName": "Tay Nải Vải Lụa",
        "描述": "Tay nải vải lụa, bọc đồ đạc chẳng dính bụi trần",
        "可交易": true,
        "买入价格": 900,
        "稀有度": 3, // 普通稀有
        "卖出价格": 450,
        "可使用": false,
        "影响属性": {},
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "绣花鞋": {
        "displayName": "Giày Thêu Hoa",
        "描述": "Giày vải thêu hoa, đi vào êm chân mềm mại",
        "可交易": true,
        "买入价格": 1100,
        "稀有度": 3, // 普通稀有
        "卖出价格": 550,
        "可使用": false,
        "影响属性": {},
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "铜酒壶": {
        "displayName": "Bình Rượu Đồng",
        "描述": "Bình đồng vững chãi, hâm rượu chẳng rò rỉ",
        "可交易": true,
        "买入价格": 1200,
        "稀有度": 3, // 普通稀有
        "卖出价格": 600,
        "可使用": false,
        "影响属性": {},
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "细铁锅": {
        "displayName": "Nồi Sắt Mỏng",
        "描述": "Nồi nhỏ bằng sắt mịn, nấu nướng chịu lửa tốt",
        "可交易": true,
        "买入价格": 1300,
        "稀有度": 3, // 普通稀有
        "卖出价格": 650,
        "可使用": false,
        "影响属性": {},
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "皮护腕": {
        "displayName": "Hộ Uyển Da",
        "描述": "Một đôi hộ uyển bằng da, làm việc chống trầy xước",
        "可交易": true,
        "买入价格": 950,
        "稀有度": 3, // 普通稀有
        "卖出价格": 475,
        "可使用": false,
        "影响属性": {},
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "黄铜香炉": {
        "displayName": "Lư Hương Đồng Vàng",
        "描述": "Lư đồng nhỏ nhắn, đốt hương giúp an thần",
        "可交易": true,
        "买入价格": 1400,
        "稀有度": 3, // 普通稀有
        "卖出价格": 700,
        "可使用": false,
        "影响属性": {},
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "竹简册": {
        "displayName": "Thẻ Tre Chép Chữ",
        "描述": "Mấy quyển thẻ tre, dùng chép sách luyện chữ",
        "可交易": true,
        "买入价格": 1000,
        "稀有度": 3, // 普通稀有
        "卖出价格": 500,
        "可使用": false,
        "影响属性": {},
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "石磨片": {
        "displayName": "Phiến Cối Đá",
        "描述": "Một phiến cối đá, dùng giã gạo nghiền bột",
        "可交易": true,
        "买入价格": 1500,
        "稀有度": 3, // 普通稀有
        "卖出价格": 750,
        "可使用": false,
        "影响属性": {},
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "盐茶砖": {
        "displayName": "Bánh Trà Muối",
        "描述": "Một bánh trà muối ép, pha uống giải mệt giữ ấm thân thể",
        "可交易": true,
        "买入价格": 1250,
        "稀有度": 3, // 普通稀有
        "卖出价格": 625,
        "可使用": false,
        "影响属性": {},
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "皮革鞍垫": {
        "displayName": "Đệm Yên Ngựa Da",
        "描述": "Đệm da dày dặn, cưỡi ngựa đường dài không bị cấn đau",
        "可交易": true,
        "买入价格": 1350,
        "稀有度": 3, // 普通稀有
        "卖出价格": 675,
        "可使用": false,
        "影响属性": {},
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "细瓷茶具": {
        "displayName": "Bộ Trà Cụ Sứ Mịn",
        "描述": "Bộ đồ trà bằng sứ mịn, dùng đãi khách rất đỗi trang nhã",
        "可交易": true,
        "买入价格": 2600,
        "稀有度": 4, // 稍稀有
        "卖出价格": 1300,
        "可使用": false,
        "影响属性": {},
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "银丝针包": {
        "displayName": "Túi Kim Chỉ Tơ Bạc",
        "描述": "Kim bạc nhỏ mảnh, may vá rất đỗi thuận tay",
        "可交易": true,
        "买入价格": 2800,
        "稀有度": 4, // 稍稀有
        "卖出价格": 1400,
        "可使用": false,
        "影响属性": {},
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "漆木棋盒": {
        "displayName": "Hộp Cờ Gỗ Sơn Mài",
        "描述": "Hộp đựng quân cờ bằng gỗ sơn mài, cất quân chẳng lẫn lộn",
        "可交易": true,
        "买入价格": 3000,
        "稀有度": 4, // 稍稀有
        "卖出价格": 1500,
        "可使用": false,
        "影响属性": {},
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "羊脂蜡烛": {
        "displayName": "Nến Mỡ Cừu",
        "描述": "Nến làm từ mỡ cừu, khi cháy không bốc khói",
        "可交易": true,
        "买入价格": 2500,
        "稀有度": 4, // 稍稀有
        "卖出价格": 1250,
        "可使用": false,
        "影响属性": {},
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "细皮马鞍": {
        "displayName": "Yên Ngựa Da Mịn",
        "描述": "Yên ngựa bằng da mịn, cưỡi lâu chẳng bị cọ rách",
        "可交易": true,
        "买入价格": 3800,
        "稀有度": 4, // 稍稀有
        "卖出价格": 1900,
        "可使用": false,
        "影响属性": {},
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "铜镜": {
        "displayName": "Gương Đồng",
        "描述": "Một chiếc gương đồng, dùng soi mặt chỉnh trang y quan",
        "可交易": true,
        "买入价格": 2700,
        "稀有度": 4, // 稍稀有
        "卖出价格": 1350,
        "可使用": false,
        "影响属性": {},
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "绸扇": {
        "displayName": "Quạt Lụa",
        "描述": "Quạt lụa gió mát thanh tao, ngày hạ dùng giải nhiệt",
        "可交易": true,
        "买入价格": 2900,
        "稀有度": 4, // 稍稀有
        "卖出价格": 1450,
        "可使用": false,
        "影响属性": {},
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "漆画匣": {
        "displayName": "Hộp Sơn Vẽ Hoa",
        "描述": "Hộp sơn mài vẽ hoa văn, cất giữ đồ vật sạch sẽ gọn gàng",
        "可交易": true,
        "买入价格": 3200,
        "稀有度": 4, // 稍稀有
        "卖出价格": 1600,
        "可使用": false,
        "影响属性": {},
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "香酒小坛": {
        "displayName": "Vò Nhỏ Rượu Thơm",
        "描述": "Vò nhỏ đựng rượu ủ lâu năm, mở nắp liền thoảng hương thơm",
        "可交易": true,
        "买入价格": 3400,
        "稀有度": 4, // 稍稀有
        "卖出价格": 1700,
        "可使用": false,
        "影响属性": {},
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "驿路地图": {
        "displayName": "Bản Đồ Dịch Lộ",
        "描述": "Tập bản đồ các tuyến dịch trạm, đi xa chẳng sợ lạc đường",
        "可交易": true,
        "买入价格": 4000,
        "稀有度": 4, // 稍稀有
        "卖出价格": 2000,
        "可使用": false,
        "影响属性": {},
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "鎏铜熏炉": {
        "displayName": "Lư Xông Trầm Mạ Đồng",
        "描述": "Lư nhỏ mạ đồng, khói hương mảnh nhẹ không hắc mũi",
        "可交易": true,
        "买入价格": 8000,
        "稀有度": 5, // 稀有
        "卖出价格": 4000,
        "可使用": false,
        "影响属性": {},
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "蜀锦绸段": {
        "displayName": "Đoạn Gấm Thục",
        "描述": "Một tấm gấm Thục quý giá, đường vân dệt tinh xảo mịn màng",
        "可交易": true,
        "买入价格": 9000,
        "稀有度": 5, // 稀有
        "卖出价格": 4500,
        "可使用": false,
        "影响属性": {},
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "玉髓印章": {
        "displayName": "Ấn Chương Ngọc Tủy",
        "描述": "Con dấu nhỏ bằng ngọc tủy, đóng ấn lưu danh thư họa",
        "可交易": true,
        "买入价格": 8500,
        "稀有度": 5, // 稀有
        "卖出价格": 4250,
        "可使用": false,
        "影响属性": {},
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "乳香小盒": {
        "displayName": "Hộp Nhỏ Nhũ Hương",
        "描述": "Một hộp nhũ hương, mùi thơm dịu nhẹ ôn hòa",
        "可交易": true,
        "买入价格": 8200,
        "稀有度": 5, // 稀有
        "卖出价格": 4100,
        "可使用": false,
        "影响属性": {},
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "青玉佩片": {
        "displayName": "Thanh Ngọc Bội Phiến",
        "描述": "Miếng thanh ngọc mỏng, chạm tay vào liền thấy mát lạnh",
        "可交易": true,
        "买入价格": 8800,
        "稀有度": 5, // 稀有
        "卖出价格": 4400,
        "可使用": false,
        "影响属性": {},
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "细金发簪": {
        "displayName": "Trâm Vàng Mảnh",
        "描述": "Trâm cài tóc bằng vàng mảnh, búi tóc gọn gàng chắc chắn",
        "可交易": true,
        "买入价格": 9500,
        "稀有度": 5, // 稀有
        "卖出价格": 4750,
        "可使用": false,
        "影响属性": {},
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "琥珀烟嘴": {
        "displayName": "Tẩu Ngậm Hổ Phách",
        "描述": "Tẩu ngậm bằng hổ phách, ngậm vào êm mượt không chát miệng",
        "可交易": true,
        "买入价格": 8700,
        "稀有度": 5, // 稀有
        "卖出价格": 4350,
        "可使用": false,
        "影响属性": {},
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "西域彩釉碗": {
        "displayName": "Bát Men Màu Tây Vực",
        "描述": "Bát tráng men màu đặc sắc Tây Vực, sắc men tươi sáng rực rỡ",
        "可交易": true,
        "买入价格": 8400,
        "稀有度": 5, // 稀有
        "卖出价格": 4200,
        "可使用": false,
        "影响属性": {},
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "皮影箱": {
        "displayName": "Rương Rối Bóng Da",
        "描述": "Một rương rối bóng da, vật dụng thường thấy của gánh hát",
        "可交易": true,
        "买入价格": 9200,
        "稀有度": 5, // 稀有
        "卖出价格": 4600,
        "可使用": false,
        "影响属性": {},
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "银缕腰饰": {
        "displayName": "Yêu Sức Chỉ Bạc",
        "描述": "Phụ kiện thắt lưng kết chỉ bạc, buộc áo lên ánh sắc lấp lánh",
        "可交易": true,
        "买入价格": 9800,
        "稀有度": 5, // 稀有
        "卖出价格": 4900,
        "可使用": false,
        "影响属性": {},
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "和田玉环": {
        "displayName": "Vòng Ngọc Hòa Điền",
        "描述": "Vòng ngọc Hòa Điền, chất ngọc ôn nhuận sáng bóng",
        "可交易": true,
        "买入价格": 12000,
        "稀有度": 6, // 很稀有
        "卖出价格": 6000,
        "可使用": false,
        "影响属性": {},
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "胡旋银铃": {
        "displayName": "Chuông Bạc Hồ Toàn",
        "描述": "Một đôi chuông bạc, bước đi liền vang tiếng thanh thúy",
        "可交易": true,
        "买入价格": 13000,
        "稀有度": 6, // 很稀有
        "卖出价格": 6500,
        "可使用": false,
        "影响属性": {},
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "细金镯": {
        "displayName": "Vòng Tay Vàng Mảnh",
        "描述": "Vòng đeo tay bằng vàng mảnh, trọng lượng vừa phải",
        "可交易": true,
        "买入价格": 13500,
        "稀有度": 6, // 很稀有
        "卖出价格": 6750,
        "可使用": false,
        "影响属性": {},
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "透雕香盒": {
        "displayName": "Hộp Hương Chạm Lọng",
        "描述": "Hộp hương chạm lọng tinh xảo, hương thơm từ trong thoang thoảng tỏa ra",
        "可交易": true,
        "买入价格": 14000,
        "稀有度": 6, // 很稀有
        "卖出价格": 7000,
        "可使用": false,
        "影响属性": {},
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "古城铜券": {
        "displayName": "Đồng Khoán Cổ Thành",
        "描述": "Thẻ đồng cổ thành, có thể lưu thông tại các phiên chợ",
        "可交易": true,
        "买入价格": 12500,
        "稀有度": 6, // 很稀有
        "卖出价格": 6250,
        "可使用": false,
        "影响属性": {},
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "龟兹琵琶": {
        "displayName": "Đàn Tỳ Bà Quy Tư",
        "描述": "Đàn tỳ bà xứ Quy Tư, âm sắc trong trẻo vang xa",
        "可交易": true,
        "买入价格": 15000,
        "稀有度": 6, // 很稀有
        "卖出价格": 7500,
        "可使用": false,
        "影响属性": {},
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "西域彩陶壶": {
        "displayName": "Bình Gốm Màu Tây Vực",
        "描述": "Một chiếc bình gốm màu Tây Vực, hoa văn chạm vẽ tinh tế",
        "可交易": true,
        "买入价格": 14500,
        "稀有度": 6, // 很稀有
        "卖出价格": 7250,
        "可使用": false,
        "影响属性": {},
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "雕花马鞍": {
        "displayName": "Yên Ngựa Chạm Hoa",
        "描述": "Yên ngựa chạm khắc hoa văn, đường nét công phu của bậc thợ khéo",
        "可交易": true,
        "买入价格": 16000,
        "稀有度": 6, // 很稀有
        "卖出价格": 8000,
        "可使用": false,
        "影响属性": {},
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "绣金披肩": {
        "displayName": "Áo Choàng Vai Thêu Chỉ Vàng",
        "描述": "Khăn choàng vai thêu chỉ vàng, vừa giữ ấm vừa sang trọng",
        "可交易": true,
        "买入价格": 15500,
        "稀有度": 6, // 很稀有
        "卖出价格": 7750,
        "可使用": false,
        "影响属性": {},
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "玉线经册": {
        "displayName": "Kinh Sách Đóng Chỉ Ngọc",
        "描述": "Sách kinh đóng gáy bằng chỉ ngọc, lật giở nhiều lần chẳng bung trang",
        "可交易": true,
        "买入价格": 15000,
        "稀有度": 6, // 很稀有
        "卖出价格": 7500,
        "可使用": false,
        "影响属性": {},
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "金错银壶": {
        "displayName": "Bình Bạc Khảm Vàng",
        "描述": "Bình bạc khảm vàng tinh xảo, cầm nắm chắc tay vững chãi",
        "可交易": true,
        "买入价格": 18000,
        "稀有度": 7, // 极稀有
        "卖出价格": 9000,
        "可使用": false,
        "影响属性": {},
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "苏合香砖": {
        "displayName": "Bánh Hương Tô Hợp",
        "描述": "Bánh hương Tô Hợp, đốt lên mùi thơm lan tỏa khắp phòng",
        "可交易": true,
        "买入价格": 19000,
        "稀有度": 7, // 极稀有
        "卖出价格": 9500,
        "可使用": false,
        "影响属性": {},
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "珊瑚念珠": {
        "displayName": "Niệm Châu San Hô",
        "描述": "Chuỗi niệm châu bằng san hô, sắc nhuận trầm ổn",
        "可交易": true,
        "买入价格": 20000,
        "稀有度": 7, // 极稀有
        "卖出价格": 10000,
        "可使用": false,
        "影响属性": {},
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "西域宝毯": {
        "displayName": "Bảo Thảm Tây Vực",
        "描述": "Tấm thảm quý dày dặn, trải ra vô cùng hoa lệ trang nhã",
        "可交易": true,
        "买入价格": 22000,
        "稀有度": 7, // 极稀有
        "卖出价格": 11000,
        "可使用": false,
        "影响属性": {},
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "鹰羽扇": {
        "displayName": "Quạt Lông Chim Ưng",
        "描述": "Một chiếc quạt kết từ lông chim ưng, quạt lên gió lộng mạnh mẽ",
        "可交易": true,
        "买入价格": 21000,
        "稀有度": 7, // 极稀有
        "卖出价格": 10500,
        "可使用": false,
        "影响属性": {},
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "琉璃灯盏": {
        "displayName": "Đèn Lưu Ly",
        "描述": "Chén đèn bằng lưu ly, ánh lửa xuyên qua trong vắt rạng ngời",
        "可交易": true,
        "买入价格": 23000,
        "稀有度": 7, // 极稀有
        "卖出价格": 11500,
        "可使用": false,
        "影响属性": {},
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "秘制药匣": {
        "displayName": "Hộp Thuốc Bí Chế",
        "描述": "Hộp thuốc chia nhiều ngăn, cất giữ đan dược rất đỗi tiện lợi",
        "可交易": true,
        "买入价格": 19500,
        "稀有度": 7, // 极稀有
        "卖出价格": 9750,
        "可使用": false,
        "影响属性": {},
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "风磨石印": {
        "displayName": "Ấn Đá Mài Gió",
        "描述": "Một quả ấn đá mài mòn theo gió cát, chữ khắc dập xuống sắc nét",
        "可交易": true,
        "买入价格": 20500,
        "稀有度": 7, // 极稀有
        "卖出价格": 10250,
        "可使用": false,
        "影响属性": {},
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "归义军旧符": {
        "displayName": "Cựu Phù Quy Nghĩa Quân",
        "描述": "Một tấm phù bài cũ kỹ, tín vật của Quy Nghĩa Quân thuở trước",
        "可交易": true,
        "买入价格": 21500,
        "稀有度": 7, // 极稀有
        "卖出价格": 10750,
        "可使用": false,
        "影响属性": {},
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "细金酒杯": {
        "displayName": "Chén Rượu Vàng Mảnh",
        "描述": "Chiếc chén đúc bằng vàng mảnh, uống rượu vào êm dịu chẳng gắt cổ",
        "可交易": true,
        "买入价格": 24000,
        "稀有度": 7, // 极稀有
        "卖出价格": 12000,
        "可使用": false,
        "影响属性": {},
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "雪山玉璧": {
        "displayName": "Tuyết Sơn Ngọc Bích",
        "描述": "Ngọc bích tròn trịa tinh khiết, sắc trắng tựa tuyết toát hơi lạnh",
        "可交易": true,
        "买入价格": 32000,
        "稀有度": 8, // 绝稀有
        "卖出价格": 16000,
        "可使用": false,
        "影响属性": {},
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "昆仑冰蚕丝": {
        "displayName": "Băng Tằm Ti Côn Luân",
        "描述": "Một sợi tơ băng tằm xứ Côn Luân, vừa dẻo dai lại nhẹ bẫng",
        "可交易": true,
        "买入价格": 35000,
        "稀有度": 8, // 绝稀有
        "卖出价格": 17500,
        "可使用": false,
        "影响属性": {},
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "古寺金经盒": {
        "displayName": "Hộp Kinh Vàng Cổ Tự",
        "描述": "Hộp đựng kinh sách nạm vàng nhỏ nhắn, dùng bảo quản kinh quyển",
        "可交易": true,
        "买入价格": 36000,
        "稀有度": 8, // 绝稀有
        "卖出价格": 18000,
        "可使用": false,
        "影响属性": {},
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "鹤纹玉壶": {
        "displayName": "Bình Ngọc Khắc Hạc",
        "描述": "Bình ngọc chạm văn hạc tiên, thanh nhã hiếm thấy",
        "可交易": true,
        "买入价格": 38000,
        "稀有度": 8, // 绝稀有
        "卖出价格": 19000,
        "可使用": false,
        "影响属性": {},
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "归义军旧旗帛": {
        "displayName": "Mảnh Cờ Cũ Quy Nghĩa Quân",
        "描述": "Mảnh lụa cờ tàn của Quy Nghĩa Quân, dấu vết năm tháng vẫn còn rõ rệt",
        "可交易": true,
        "买入价格": 37000,
        "稀有度": 8, // 绝稀有
        "卖出价格": 18500,
        "可使用": false,
        "影响属性": {},
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "天山雪莲匣": {
        "displayName": "Hộp Đựng Tuyết Liên Thiên Sơn",
        "描述": "Hộp gỗ đựng tuyết liên, cất giữ lâu ngày chẳng bị ẩm mốc",
        "可交易": true,
        "买入价格": 34000,
        "稀有度": 8, // 绝稀有
        "卖出价格": 17000,
        "可使用": false,
        "影响属性": {},
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "碧霞琉璃珠串": {
        "displayName": "Chuỗi Hạt Lưu Ly Bích Hà",
        "描述": "Chuỗi hạt lưu ly sáng trong lóng lánh, sắc ngọc thấu quang rực rỡ",
        "可交易": true,
        "买入价格": 40000,
        "稀有度": 8, // 绝稀有
        "卖出价格": 20000,
        "可使用": false,
        "影响属性": {},
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "波斯金杯": {
        "displayName": "Chén Vàng Ba Tư",
        "描述": "Một chiếc chén vàng, hoa văn mang đậm phong vị dị vực Ba Tư",
        "可交易": true,
        "买入价格": 42000,
        "稀有度": 8, // 绝稀有
        "卖出价格": 21000,
        "可使用": false,
        "影响属性": {},
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "西域王庭铜印": {
        "displayName": "Ấn Đồng Vương Đình Tây Vực",
        "描述": "Ấn đồng của vương đình Tây Vực, nét khắc viền ngoài vẫn rõ ràng",
        "可交易": true,
        "买入价格": 39000,
        "稀有度": 8, // 绝稀有
        "卖出价格": 19500,
        "可使用": false,
        "影响属性": {},
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "云母夜行灯": {
        "displayName": "Đèn Dạ Hành Vân Mẫu",
        "描述": "Đèn nhỏ khảm đá vân mẫu, đi đêm ánh sáng êm dịu chẳng lóa mắt",
        "可交易": true,
        "买入价格": 33000,
        "稀有度": 8, // 绝稀有
        "卖出价格": 16500,
        "可使用": false,
        "影响属性": {},
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "佛寺舍利匣": {
        "displayName": "Hộp Xá Lợi Phật Tự",
        "描述": "Hộp nhỏ đựng xá lợi, niêm phong bảo hộ vô cùng nghiêm mật",
        "可交易": true,
        "买入价格": 60000,
        "稀有度": 9, // 传世珍宝
        "卖出价格": 30000,
        "可使用": false,
        "影响属性": {},
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "祭天玉圭": {
        "displayName": "Ngọc Khuê Tế Thiên",
        "描述": "Một thanh ngọc khuê tế trời, lễ khí truyền đời quý báu",
        "可交易": true,
        "买入价格": 65000,
        "稀有度": 9, // 传世珍宝
        "卖出价格": 32500,
        "可使用": false,
        "影响属性": {},
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "天山圣泉玉瓶": {
        "displayName": "Bình Ngọc Thánh Tuyền Thiên Sơn",
        "描述": "Bình ngọc đựng nước thánh tuyền, mát lạnh ngàn năm chẳng biến chất",
        "可交易": true,
        "买入价格": 72000,
        "稀有度": 9, // 传世珍宝
        "卖出价格": 36000,
        "可使用": false,
        "影响属性": {},
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "千年沉香木芯": {
        "displayName": "Lõi Gỗ Trầm Hương Ngàn Năm",
        "描述": "Lõi gỗ trầm hương ngàn năm, cất giữ bao lâu hương thơm vẫn chẳng tan",
        "可交易": true,
        "买入价格": 70000,
        "稀有度": 9, // 传世珍宝
        "卖出价格": 35000,
        "可使用": false,
        "影响属性": {},
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "九曲琉璃盘": {
        "displayName": "Đĩa Lưu Ly Cửu Khúc",
        "描述": "Một chiếc đĩa lưu ly, hoa văn uốn lượn chín khúc huyền ảo",
        "可交易": true,
        "买入价格": 68000,
        "稀有度": 9, // 传世珍宝
        "卖出价格": 34000,
        "可使用": false,
        "影响属性": {},
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "西域王庭金印": {
        "displayName": "Kim Ấn Vương Đình Tây Vực",
        "描述": "Kim ấn nặng trịch uy nghiêm, dấu ấn khắc sâu sắc nét",
        "可交易": true,
        "买入价格": 78000,
        "稀有度": 9, // 传世珍宝
        "卖出价格": 39000,
        "可使用": false,
        "影响属性": {},
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "金丝织锦袍": {
        "displayName": "Gấm Bào Dệt Chỉ Vàng",
        "描述": "Áo bào dệt bằng gấm tơ vàng, hoa quý mà chẳng phô trương",
        "可交易": true,
        "买入价格": 85000,
        "稀有度": 9, // 传世珍宝
        "卖出价格": 42500,
        "可使用": false,
        "影响属性": {},
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "玄铁错金剑鞘": {
        "displayName": "Vỏ Kiếm Huyền Thiết Khảm Vàng",
        "描述": "Vỏ kiếm đúc từ huyền thiết, nạm vàng làm hoa văn trang sức",
        "可交易": true,
        "买入价格": 90000,
        "稀有度": 9, // 传世珍宝
        "卖出价格": 45000,
        "可使用": false,
        "影响属性": {},
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "皇赐鎏金册": {
        "displayName": "Kim Sách Hoàng Ban Mạ Vàng",
        "描述": "Trang sách mạ vàng do triều đình ban thưởng, nét chữ phân minh",
        "可交易": true,
        "买入价格": 82000,
        "稀有度": 9, // 传世珍宝
        "卖出价格": 41000,
        "可使用": false,
        "影响属性": {},
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    },
    "星象玉仪": {
        "displayName": "Ngọc Nghi Tinh Tượng",
        "描述": "Một kiện ngọc nghi tinh xảo, khí cụ dùng để quan trắc thiên tượng",
        "可交易": true,
        "买入价格": 76000,
        "稀有度": 9, // 传世珍宝
        "卖出价格": 38000,
        "可使用": false,
        "影响属性": {},
        "可装备": false,
        "装备类型": null,
        "装备属性": {}
    }
};
