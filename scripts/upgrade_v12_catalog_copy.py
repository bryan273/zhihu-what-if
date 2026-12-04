"""Upgrade static/data/{en,zh,vi}/catalog.json to the v12 7-category curated taxonomy
with punchy situation-first titles, crisp 1-sentence premises, and popular/recent flags.
Zero em dashes. Preserves all 33 verified scenario files untouched.
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

CAT_LABELS = {
    "career_power": {
        "en": "Career & Power",
        "zh": "职场与权力",
        "vi": "Sự nghiệp & Quyền lực",
    },
    "love_relationships": {
        "en": "Love & Relationships",
        "zh": "亲密关系",
        "vi": "Tình yêu & Mối quan hệ",
    },
    "marriage_family": {
        "en": "Marriage & Family",
        "zh": "婚姻与家庭",
        "vi": "Hôn nhân & Gia đình",
    },
    "money_survival": {
        "en": "Money & Survival",
        "zh": "金钱与生存",
        "vi": "Tiền bạc & Sinh tồn",
    },
    "ethics_dilemmas": {
        "en": "Ethics & Moral Dilemmas",
        "zh": "伦理与两难",
        "vi": "Đạo đức & Thế khó",
    },
    "identity_life": {
        "en": "Identity & Personal Life",
        "zh": "自我与人生",
        "vi": "Bản sắc & Cuộc sống",
    },
    "unexpected_situations": {
        "en": "Unexpected Situations",
        "zh": "突发变局",
        "vi": "Tình huống bất ngờ",
    },
}

# (cat, popular, recent, {lang: (title, one_sentence_blurb)})
CURATION = {
    "jaycent_elyssa": (
        "career_power", True, True,
        {
            "en": ("The Price of Being Powerful", "A $4B cloud deal, an export audit, a 30-year marriage, and an attraction your board is already watching."),
            "zh": ("权力的代价", "一场40亿美元的云端交易、出口审查、三十年婚姻，与董事会已经盯上的一段越界吸引。"),
            "vi": ("Cái Giá Của Quyền Lực", "Thương vụ 4 tỷ USD, cuộc thanh tra xuất khẩu, cuộc hôn nhân 30 năm và sức hút mà hội đồng quản trị đang dõi theo."),
        },
    ),
    "sam_board_coup": (
        "ethics_dilemmas", True, True,
        {
            "en": ("You Have 48 Hours Before the Board Ousts You", "Your safety board scheduled a surprise Monday removal vote while a $90B tender offer sits unsigned on your desk."),
            "zh": ("距离董事会罢免只剩48小时", "安全董事会在周五深夜发起突袭罢免，而一份900亿美元的要约收购还躺在你的桌上。"),
            "vi": ("48 Giờ Trước Khi Hội Đồng Lật Đổ Bạn", "Hội đồng quản trị bất ngờ lên lịch bỏ phiếu phế truất vào thứ Hai trong khi thương vụ 90 tỷ USD chưa ký."),
        },
    ),
    "elan_split_bet": (
        "money_survival", True, True,
        {
            "en": ("$40 Million Left, Two Dying Companies", "Your rocket has one launch left and your car factory has 72 hours of payroll before both collapse."),
            "zh": ("最后的4000万美元，两家濒死公司", "火箭只剩最后一次发射机会，车厂的发薪日只剩72小时，你必须决定把最后的钱押给谁。"),
            "vi": ("40 Triệu USD Cuối Cùng, Hai Công Ty Hấp Hối", "Tên lửa chỉ còn một lần phóng cuối cùng và nhà máy xe chỉ còn 72 giờ tiền lương trước khi sụp đổ."),
        },
    ),
    "career": (
        "career_power", True, False,
        {
            "en": ("Take the Offer Abroad or Stay Home?", "A high-upside role overseas demands your cash runway, work visa, and every safety net you built at home."),
            "zh": ("出国打拼，还是留在国内？", "一份海外工作机会摆在眼前，代价是现金流、签证风险与你熟悉的人脉退路。"),
            "vi": ("Nhận Việc Nước Ngoài Hay Ở Lại Quê Nhà?", "Cơ hội làm việc quốc tế mở ra triển vọng lớn nhưng đòi hỏi toàn bộ tiền dự phòng, thị thực và mạng lưới quen thuộc của bạn."),
        },
    ),
    "startup": (
        "unexpected_situations", True, False,
        {
            "en": ("Quit Your Job or Build in Secret?", "You have twelve months of savings to turn an idea into paying customers before your runway hits zero."),
            "zh": ("辞职创业，还是先暗中验证？", "你只有十二个月的现金储备，必须在弹尽粮绝前证明客户真的愿意买单。"),
            "vi": ("Nghỉ Việc Khởi Nghiệp Hay Thử Nghiệm Trong Âm Thầm?", "Bạn chỉ có mười hai tháng tiền dự phòng để chứng minh khách hàng sẵn sàng trả tiền trước khi cạn vốn."),
        },
    ),
    "masters": (
        "identity_life", False, False,
        {
            "en": ("Leave for a Degree or Start Earning?", "Tuition, visa odds, and two years out of the market compete with the career momentum you could build right now."),
            "zh": ("出国读研，还是先攒工作经验？", "学费、签证与两年空窗期，正在和你此刻能拿到的职场筹码正面拉扯。"),
            "vi": ("Du Học Thạc Sĩ Hay Đi Làm Kiếm Tiền Trước?", "Học phí, rủi ro thị thực và hai năm rời thị trường đang kéo ngược lại đà thăng tiến bạn có thể xây ngay lúc này."),
        },
    ),
    "ai_pivot": (
        "career_power", False, True,
        {
            "en": ("Cut Your Pay to Pivot Into AI?", "Your current skill set is aging fast, and every route into AI demands either a salary drop or your nights and weekends."),
            "zh": ("降薪转行做 AI，值得吗？", "老本行正在加速贬值，而通往 AI 的每条路都要你用降薪或透支业余时间来换。"),
            "vi": ("Chấp Nhận Giảm Lương Để Chuyển Sang AI?", "Kỹ năng cũ đang lỗi thời nhanh chóng, và mọi lối rẽ vào AI đều đòi hỏi giảm thu nhập hoặc đánh đổi mọi buổi tối của bạn."),
        },
    ),
    "tier1_home": (
        "unexpected_situations", False, False,
        {
            "en": ("Leave the Megacity Before It Burns You Out?", "A well-paid job is draining your life, and breaking your lease could reshape your income and identity overnight."),
            "zh": ("逃离一线城市，还是咬牙留下？", "高薪正在一点点榨干你，而退租离开可能会在一夜之间改写你的收入与圈层。"),
            "vi": ("Rời Bỏ Đô Thị Lớn Trước Khi Kiệt Sức?", "Công việc lương cao đang bào mòn bạn từng ngày, nhưng bỏ phố có thể thay đổi hoàn toàn thu nhập và vị thế của bạn."),
        },
    ),
    "toxic_boss": (
        "career_power", True, False,
        {
            "en": ("Your Boss Wants Control Over Everything", "A golden paycheck comes attached to a micromanager who tracks every hour and punishes every boundary."),
            "zh": ("高薪，但老板控制欲窒息", "一份高薪绑着一个连你上厕所都要计时的控制狂上司，你的底线还值多少钱？"),
            "vi": ("Lương Cao Nhưng Sếp Kiểm Soát Mọi Thứ", "Mức lương đáng mơ ước đi kèm một người sếp soi mói từng giờ và trừng phạt mọi ranh giới bạn đặt ra."),
        },
    ),
    "manager_ic": (
        "career_power", False, False,
        {
            "en": ("Take the Manager's Chair or Guard Your Craft?", "Your director offers bigger scope and politics, while the hands-on work you love slips further out of reach."),
            "zh": ("转管理岗，还是死守技术手艺？", "总监递来更大的职权与汇报线，代价是远离你真正热爱的核心手艺与生活节奏。"),
            "vi": ("Lên Ghế Quản Lý Hay Giữ Nghề Chuyên Môn?", "Giám đốc trao cho bạn quyền hạn lớn hơn cùng những cuộc họp chính trị, kéo bạn rời xa chuyên môn bạn yêu thích."),
        },
    ),
    "love_money": (
        "love_relationships", True, False,
        {
            "en": ("Deep Love, Incompatible Money Habits", "You love them deeply, yet hidden family debt and reckless spending threaten every future you try to build."),
            "zh": ("很相爱，但消费观彻底撕裂", "你深爱着对方，但失控的消费习惯与原生家庭债务正在蚕食你们的未来。"),
            "vi": ("Yêu Sâu Đậm Nhưng Tài Chính Lệch Pha", "Bạn yêu họ thật lòng, nhưng thói quen tiêu xài và khoản nợ gia đình đang đe dọa mọi tương lai chung."),
        },
    ),
    "ldr_move": (
        "love_relationships", False, False,
        {
            "en": ("Quit Your City for Cross-Country Love?", "Two years of long-distance flights have pushed one of you to abandon a thriving career hub or end the bond."),
            "zh": ("为了异地恋，放弃自己的城市吗？", "两年跨城奔波已经耗尽耐心，如今必须有人离开事业重心，或者就此止步。"),
            "vi": ("Bỏ Thành Phố Của Bạn Vì Tình Yêu Xa?", "Hai năm bay đi bay lại đã chạm giới hạn: hoặc một người từ bỏ trung tâm sự nghiệp, hoặc cả hai buông tay."),
        },
    ),
    "ex_return": (
        "love_relationships", True, True,
        {
            "en": ("Your Ex Wants One More Season", "A year after the breakup, they message saying they changed, giving you one season to risk opening old wounds."),
            "zh": ("分手一年后，前任说想重新开始", "沉寂一年后对方发来消息说自己真的变了，你要不要再赌一次旧伤复发的风险？"),
            "vi": ("Người Yêu Cũ Muốn Thử Lại Thêm Một Mùa", "Một năm sau chia tay, họ nhắn tin nói mình đã thay đổi, buộc bạn cân nhắc giữa niềm tin mới và vết thương cũ."),
        },
    ),
    "emotional_gap": (
        "love_relationships", False, False,
        {
            "en": ("Steady Partner, Lonely Nights", "Your partner keeps every practical promise yet shuts down every time you ask to be truly heard."),
            "zh": ("靠谱的伴侣，孤独的夜晚", "对方兑现了所有现实承诺，却在你最需要情绪回应的时刻彻底沉默。"),
            "vi": ("Bạn Đời Đáng Tin Nhưng Đêm Về Vẫn Cô Đơn", "Người ấy giữ trọn mọi lời hứa thực tế nhưng lại đóng băng cảm xúc mỗi khi bạn cần được lắng nghe."),
        },
    ),
    "inlaw_boundary": (
        "marriage_family", False, False,
        {
            "en": ("Two Families, One Wedding, Zero Boundaries", "Your venue is half-booked and both sets of parents expect a veto over your apartment, money, and Sundays."),
            "zh": ("婚礼在即，双方父母越界插手", "婚期将近，两家父母对你们的房子、宾客和周末行程都有否决权，你该怎么划清边界？"),
            "vi": ("Hai Gia Đình, Một Đám Cưới, Không Có Ranh Giới", "Sảnh cưới đã đặt cọc và cả hai bên cha mẹ đều muốn quyết định căn hộ, tiền bạc lẫn lịch cuối tuần của bạn."),
        },
    ),
    "phd_work": (
        "identity_life", False, False,
        {
            "en": ("Four Years in a Lab or Start Your Life?", "With your thesis defended, you must choose between a funded PhD stipend, an industry paycheck, or a risky detour."),
            "zh": ("读博四年，还是直接进业界？", "硕士答辩刚结束，全奖博士、企业高薪与研发过渡摆在面前，每条路都改写未来十年。"),
            "vi": ("Bốn Năm Làm Tiến Sĩ Hay Bước Ra Thị Trường?", "Vừa bảo vệ xong luận văn thạc sĩ, bạn phải chọn giữa học bổng tiến sĩ, mức lương doanh nghiệp hay lối rẽ R&D."),
        },
    ),
    "civil_exam": (
        "unexpected_situations", False, False,
        {
            "en": ("One Last Shot at Public-Sector Stability", "A volatile job market makes the civil service exam look like a shelter, but one more failed cycle costs a full year."),
            "zh": ("押上一年备考体制内，值吗？", "就业市场动荡让体制内成了避风港，但你只有一次止损周期，输了就是一整年的沉没成本。"),
            "vi": ("Lần Cuối Đánh Cược Vào Kỳ Thi Công Chức", "Thị trường việc làm bất ổn khiến biên chế trông như phao cứu sinh, nhưng trượt thêm một kỳ sẽ mất trọn một năm."),
        },
    ),
    "double_major": (
        "identity_life", False, False,
        {
            "en": ("Delay Graduation to Escape the Wrong Major?", "Halfway through college your degree feels like a dead end, forcing a trade between extra tuition and self-taught risk."),
            "zh": ("延毕修双学位，还是按时毕业自学？", "大学读到一半发现本专业前景黯淡，你必须在延毕成本与跨界自学之间做出选择。"),
            "vi": ("Trễ Tốt Nghiệp Để Thoát Khỏi Ngành Học Sai?", "Đi nửa chặng đại học mới thấy ngành hiện tại bế tắc, bạn phải chọn giữa học thêm bằng hai hay tự rẽ hướng."),
        },
    ),
    "parttime_mba": (
        "career_power", False, False,
        {
            "en": ("Take a Loan for an MBA or Lead Now?", "Five years into your career, an executive degree promises a sharper network at the price of debt and lost weekends."),
            "zh": ("贷款读在职 MBA，还是直接拼实战？", "工作第五年，名校 MBA 许诺人脉与光环，代价是学费贷款与整整两年的周末。"),
            "vi": ("Vay Tiền Học MBA Hay Tự Vươn Lên Từ Thực Chiến?", "Năm năm đi làm, tấm bằng MBA hứa hẹn mạng lưới và uy tín nhưng đánh đổi bằng khoản vay và mọi ngày cuối tuần."),
        },
    ),
    "buy_rent": (
        "money_survival", True, False,
        {
            "en": ("Sign a 30-Year Mortgage or Stay Liquid?", "Sinking every dollar into a down payment buys permanence while locking up your freedom and investment flexibility."),
            "zh": ("背三十年房贷，还是租房保现金？", "掏空积蓄买房能换来安稳归属，却也会在未来数十年里锁死你的现金流与选择权。"),
            "vi": ("Ký Nợ Mua Nhà 30 Năm Hay Giữ Tiền Tự Do?", "Dồn toàn bộ tiết kiệm vào khoản trả trước mang lại sự ổn định nhưng khóa chặt tự do tài chính nhiều thập kỷ."),
        },
    ),
    "family_support": (
        "marriage_family", True, False,
        {
            "en": ("How Much Do You Owe Your Family Each Month?", "Monthly transfers to parents and siblings are draining your emergency fund while your partner waits for a firm rule."),
            "zh": ("每月给家里打钱，底线在哪里？", "源源不断的家庭汇款正在掏空你的应急金，而身旁的伴侣正等着你立下一条边界。"),
            "vi": ("Mỗi Tháng Bạn Nợ Gia Đình Bao Nhiêu?", "Những khoản chuyển tiền đều đặn về nhà đang làm cạn quỹ dự phòng trong khi bạn đời chờ bạn đặt ra giới hạn."),
        },
    ),
    "freelance_leap": (
        "money_survival", False, False,
        {
            "en": ("Leave Your Salary Behind to Go Solo?", "Your side clients finally match your day job, yet one dry quarter without a paycheck could wipe out your momentum."),
            "zh": ("副业追平主业，现在辞职单干吗？", "副业收入终于赶上工资，但离开稳态薪水后，只要一个淡季就可能打乱全部节奏。"),
            "vi": ("Bỏ Lương Cố Định Để Làm Tự Do Toàn Thời Gian?", "Thu nhập tay trái đã ngang bằng lương chính, nhưng chỉ một quý mất khách có thể cuốn trôi mọi đà tăng trưởng."),
        },
    ),
    "debt_payoff": (
        "money_survival", False, False,
        {
            "en": ("Wipe Out Debt Now or Guard Your Cash?", "A surprise bonus lands while 6.8% debt compounds against your thin emergency buffer."),
            "zh": ("拿到奖金，先还高息债还是留现金？", "一笔意外奖金到账，一边是不断滚雪球的 6.8% 债务，一边是薄弱的应急底气。"),
            "vi": ("Trả Sạch Nợ Ngay Hay Giữ Tiền Mặt Phòng Thân?", "Khoản thưởng vừa về tài khoản trong khi món nợ lãi suất 6,8% đang ăn mòn quỹ dự phòng mỏng manh của bạn."),
        },
    ),
    "roommate_solo": (
        "money_survival", False, False,
        {
            "en": ("Pay Double for a Quiet Room of Your Own?", "Sleepless nights with loud roommates are costing your focus, yet living solo cuts your savings rate in half."),
            "zh": ("花双倍房租换一个安静的夜晚？", "合租室友的噪音正在摧毁你的睡眠与效率，但搬去独居会让你的储蓄率直接腰斩。"),
            "vi": ("Trả Tiền Thuê Gấp Đôi Để Có Một Căn Phòng Yên Tĩnh?", "Những đêm mất ngủ vì bạn cùng phòng đang hủy hoại sự tập trung của bạn, nhưng ở riêng sẽ cắt đôi tiền tiết kiệm."),
        },
    ),
    "join_early": (
        "ethics_dilemmas", False, False,
        {
            "en": ("Employee #3 for Your Best Friend or Big Tech?", "Your closest friend needs you at a fragile startup while a top-tier corporate offer expires on Friday."),
            "zh": ("帮挚友做第 3 号员工，还是去大厂？", "最好的朋友邀你降薪入局创业，而大厂的高薪录用信周五就会过期。"),
            "vi": ("Làm Nhân Viên Số 3 Cho Bạn Thân Hay Vào Tập Đoàn Lớn?", "Người bạn thân nhất cần bạn ở startup non trẻ đúng lúc lời mời lương cao từ tập đoàn hết hạn vào thứ Sáu."),
        },
    ),
    "brick_cafe": (
        "ethics_dilemmas", False, False,
        {
            "en": ("Bet Your Life Savings on One Street Corner?", "A dream storefront lease is open today, tempting you to skip small pop-up tests and risk everything at once."),
            "zh": ("押上全部积蓄开一家理想咖啡馆？", "心仪的街角铺面今天就要签约，你会直接押上身家，还是先做低成本测试？"),
            "vi": ("Đặt Cược Toàn Bộ Tiền Tiết Kiệm Vào Một Góc Phố?", "Mặt bằng quán cà phê mơ ước đang mở ký hôm nay, cám dỗ bạn bỏ qua bước thử nghiệm nhỏ để đánh cược tất cả."),
        },
    ),
    "cofounder_split": (
        "ethics_dilemmas", True, False,
        {
            "en": ("Would You Force Out Your Own Co-Founder?", "Eight months in, your 50/50 partner misses every deadline while your cash runway shrinks by the week."),
            "zh": ("合伙人拖后腿，要不要摊牌分手？", "创业第八个月，占股五五开的合伙人频频掉链子，而公司的现金流正在按周消耗。"),
            "vi": ("Bạn Có Dám Loại Chính Người Đồng Sáng Lập?", "Tháng thứ tám khởi nghiệp, đối tác 50/50 liên tục trễ hẹn trong khi tiền vận hành cạn dần theo từng tuần."),
        },
    ),
    "bootstrap_vc": (
        "ethics_dilemmas", False, True,
        {
            "en": ("Take $1.5M in Venture Cash or Keep 100% Control?", "Your profitable software business attracts a blitzscale term sheet that trades calm ownership for hypergrowth pressure."),
            "zh": ("拿 150 万美元融资，还是守住 100% 控制权？", "你的盈利产品收到风投橄榄枝，签下去意味着交出绝对掌控，换取狂飙与对赌压力。"),
            "vi": ("Nhận 1,5 Triệu USD Vốn Đầu Tư Hay Giữ 100% Quyền Kiểm Soát?", "Sản phẩm đang có lãi nhận được đề nghị rót vốn lớn, đánh đổi sự tự chủ lấy áp lực tăng trưởng nóng."),
        },
    ),
    "gap_reset": (
        "identity_life", False, False,
        {
            "en": ("One Promotion Away From Total Burnout", "Three years of chasing a title leave you running on empty right before the final review cycle."),
            "zh": ("离晋升只差一步，但身体已经报警", "追了三年的职级就在下一个考核季，可你的身心已经彻底亮起红灯。"),
            "vi": ("Chỉ Còn Một Bước Tới Thăng Chức Nhưng Đã Kiệt Quệ", "Ba năm chạy đua cho vị trí mới khiến cơ thể và tinh thần bạn cạn sạch ngay trước kỳ đánh giá cuối."),
        },
    ),
    "aging_parents": (
        "marriage_family", True, True,
        {
            "en": ("Your Parents Need You Home. Your Partner Can't Move.", "A sudden health scare pulls you back to your hometown while the life you built waits miles away."),
            "zh": ("父母生病需要你，伴侣却走不开", "一场突如其来的健康警报把你拉回老家，而你的伴侣与事业留在千里之外。"),
            "vi": ("Cha Mẹ Cần Bạn Về Nhà. Bạn Đời Không Thể Rời Đi.", "Một biến cố sức khỏe bất ngờ kéo bạn về quê trong khi người bạn đời và sự nghiệp vẫn ở thành phố xa."),
        },
    ),
    "late_bloom": (
        "identity_life", False, False,
        {
            "en": ("Start Over in a New Craft at 28?", "A creative calling pulls you away from a safe track, asking whether you leap now or rebuild quietly at night."),
            "zh": ("28 岁重新学一门手艺，太晚了吗？", "一份新的热爱正在召唤你离开安全轨道，你是直接转身重来，还是在深夜悄悄试水？"),
            "vi": ("Bắt Đầu Lại Với Một Nghề Mới Ở Tuổi 28?", "Một đam mê mới kéo bạn khỏi con đường an toàn, buộc bạn chọn giữa nhảy việc ngay hay âm thầm rèn luyện ban đêm."),
        },
    ),
    "childfree_kids": (
        "marriage_family", False, False,
        {
            "en": ("Bring a Child Into This Life or Stay Free?", "You and your partner face an irreversible fork between parenthood, waiting for financial safety, or remaining childfree."),
            "zh": ("要孩子，还是过丁克人生？", "你和伴侣站在不可逆的人生分岔口：立刻迎接新生命、等存款更稳，还是选择自由的二人世界。"),
            "vi": ("Sinh Con Trong Hoàn Cảnh Này Hay Giữ Tự Do Trọn Đời?", "Bạn và bạn đời đứng trước ngã rẽ không thể quay đầu: sinh con ngay, chờ tài chính vững hay chọn sống không con."),
        },
    ),
    "digital_nomad": (
        "unexpected_situations", False, True,
        {
            "en": ("No Fixed Address for Twelve Months", "Remote work hands you the entire map, trading deep friendships and routines for three countries in one year."),
            "zh": ("没有固定地址的一年数字游民", "远程工作把整张世界地图交给你，代价是用深度社交与安定感去换一年三国的漂泊。"),
            "vi": ("Mười Hai Tháng Không Địa Chỉ Cố Định", "Công việc từ xa mở ra cả bản đồ thế giới, đánh đổi tình bạn sâu sắc và nếp sống ổn định lấy ba quốc gia trong một năm."),
        },
    ),
}

def main():
    for lang in ("en", "zh", "vi"):
        p = ROOT / "static" / "data" / lang / "catalog.json"
        data = json.loads(p.read_text(encoding="utf-8"))
        out = []
        counts = {}
        for item in data:
            cid = item["id"]
            if cid not in CURATION:
                raise SystemExit(f"Missing curation mapping for {cid}")
            cat_slug, popular, recent, copy_map = CURATION[cid]
            title, blurb = copy_map[lang]
            assert "\u2014" not in title and "\u2014" not in blurb, f"Em dash in {cid}/{lang}"
            new_item = dict(item)
            new_item["cat"] = cat_slug
            new_item["category"] = CAT_LABELS[cat_slug][lang]
            new_item["title"] = title
            new_item["blurb"] = blurb
            new_item["popular"] = bool(popular)
            new_item["recent"] = bool(recent)
            out.append(new_item)
            counts[cat_slug] = counts.get(cat_slug, 0) + 1
        p.write_text(json.dumps(out, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
        print(f"Updated {lang}/catalog.json: {len(out)} scenarios -> {counts}")

if __name__ == "__main__":
    main()
