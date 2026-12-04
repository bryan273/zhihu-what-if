"""Collect real verified Zhihu posts via official zhihu_search API and build 17 new scenarios
(total 20 built-in scenarios across 6 categories in EN, ZH, VI) + catalog.json per language.
Never prints secrets; zero em dashes; zero banned phrases.
"""
import json, os, re, time, urllib.parse, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "static" / "data"
SELLER = re.compile(r"留学|教育|考研|求职|招聘|咨询|中介|助手|学院|机构|官方|顾问|导师|老师|学长|学姐|career|offer|college", re.I)

def load_secret():
    env = ROOT / ".env"
    if env.exists():
        for ln in env.read_text(encoding="utf-8").splitlines():
            if ln.startswith("ZHIHU_ACCESS_SECRET="):
                return ln.split("=", 1)[1].strip()
    return os.environ.get("ZHIHU_ACCESS_SECRET", "")

SECRET = load_secret()

def zhihu_search(query):
    if not SECRET:
        return []
    url = "https://developer.zhihu.com/api/v1/content/zhihu_search?Query=" + urllib.parse.quote(query) + "&Count=8"
    req = urllib.request.Request(url, headers={
        "Authorization": f"Bearer {SECRET}",
        "X-Request-Timestamp": str(int(time.time())),
        "Content-Type": "application/json",
    })
    try:
        with urllib.request.urlopen(req, timeout=14) as r:
            j = json.loads(r.read().decode("utf-8"))
        out = []
        for x in (j.get("Data") or {}).get("Items") or []:
            u = str(x.get("Url") or "").split("?")[0]
            if not re.match(r"^https://([a-z0-9-]+\.)*zhihu\.com/", u):
                continue
            auth = str(x.get("AuthorName") or "").strip()
            if SELLER.search(auth):
                continue
            txt = re.sub(r"\s+", " ", str(x.get("ContentText") or "")).strip()
            title = re.sub(r"\s*-\s*知乎$", "", str(x.get("Title") or "").strip())
            if not txt or not title:
                continue
            out.append({
                "id": str(x.get("ContentID") or len(out)),
                "source_title": title[:140],
                "excerpt": txt[:200],
                "source_url": u,
                "author_name": auth[:40] or "知乎用户",
            })
        return out[:4]
    except Exception:
        return []

# 17 new everyday life dilemmas across 6 categories (bringing total with career/startup/masters to 20)
NEW_CASES = [
    # ---- LOVE & RELATIONSHIPS (2-character duo choreography!) ----
    {
        "id": "love_money", "cat": "love", "order": 4, "duo": True, "mood": "love", "zone": "cafe_table", "prop": "heart_whole",
        "anim": ["hearth", {"time": "love", "obj": "dual_clock"}], "query": "伴侣消费观不同 家庭负债 分手 真实经历",
        "title": {"en": "Love vs Money Mindset: stay with a partner carrying family debt?", "zh": "感情与消费观冲突：伴侣背负家庭负担，该继续还是止损？", "vi": "Tình yêu và tư duy tiền bạc: có nên đi tiếp khi người yêu nặng gánh gia đình?"},
        "blurb": {"en": "You deeply love each other, yet clashing spending habits, family financial obligations, and uneven contributions quietly strain every plan.", "zh": "彼此感情很深，但消费观念分歧、原生家庭财务托举与付出不对等，正让共同未来越来越沉重。", "vi": "Hai người rất yêu nhau, nhưng cách chi tiêu trái ngược và gánh nặng tài chính gia đình khiến mọi kế hoạch chung liên tục căng thẳng."},
        "paths": [
            ("A", "cafe_table", "duo_close", "heart_whole",
             {"en": "Build a joint money plan together", "zh": "坦诚摊牌，共建财务规则", "vi": "Ngồi lại lập quy tắc tài chính chung"},
             {"en": "Set transparent budgets, family-support caps, and shared goals.", "zh": "明确共同账本、原生家庭支援上限与长期目标。", "vi": "Thống nhất ngân sách, hạn mức hỗ trợ gia đình và mục tiêu chung."}),
            ("B", "home_desk", "duo_tension", "coin_stack",
             {"en": "Keep finances strictly separate while dating", "zh": "恋爱期严格财务独立，先观察一年", "vi": "Tách bạch tài chính hoàn toàn và quan sát thêm"},
             {"en": "Protect your personal savings while testing whether mindset shifts.", "zh": "守住个人储蓄底线，同时观察对方消费习惯能否改变。", "vi": "Bảo vệ tiền tiết kiệm cá nhân và xem thói quen chi tiêu có thay đổi không."}),
            ("C", "transit_bridge", "duo_split", "heart_cracked",
             {"en": "Step back before deeper commitment", "zh": "在谈婚论嫁前果断降温止损", "vi": "Chủ động lùi lại trước khi ràng buộc sâu hơn"},
             {"en": "Avoid entering marriage with unresolved financial resentment.", "zh": "避免带着未解的金钱怨怼步入婚姻。", "vi": "Tránh bước vào hôn nhân với những mâu thuẫn tiền bạc chưa thể giải quyết."}),
        ],
    },
    {
        "id": "ldr_move", "cat": "love", "order": 5, "duo": True, "mood": "dusk", "zone": "airport_gate", "prop": "heart_whole",
        "anim": ["terminal", {"time": "dusk", "obj": "boarding_pass"}], "query": "异地恋 为了对方辞职去陌生城市 后悔 真实",
        "title": {"en": "Relocate my career to end long-distance love, or ask them to wait?", "zh": "为了结束异地恋辞职去对方城市，还是让感情再等一年？", "vi": "Nghỉ việc chuyển thành phố để hết yêu xa, hay để cả hai chờ thêm?"},
        "blurb": {"en": "Flights and video calls are wearing thin, yet moving cities means restarting your network and career leverage from scratch.", "zh": "跨城机票和屏幕相伴已让人疲惫，但放弃现有平台奔赴陌生城市，意味着职业与人脉重头再来。", "vi": "Những chuyến bay và cuộc gọi video dần bào mòn cả hai, nhưng chuyển thành phố đồng nghĩa với việc gây dựng lại sự nghiệp từ đầu."},
        "paths": [
            ("A", "airport_gate", "duo_close", "suitcase",
             {"en": "Move to their city first", "zh": "主动奔赴对方城市重启职业", "vi": "Chủ động chuyển tới thành phố của họ"},
             {"en": "Close the physical gap immediately while job hunting locally.", "zh": "立刻结束异地消耗，在当地重新找工作。", "vi": "Chấm dứt yêu xa ngay và tìm công việc mới tại đó."}),
            ("B", "transit_bridge", "duo_tension", "heart_whole",
             {"en": "Set a 12-month shared relocation deadline", "zh": "约定一年汇合期限，双方同步找机会", "vi": "Đặt hạn chót 12 tháng, cả hai cùng tìm cơ hội"},
             {"en": "Share the career risk equally instead of one-sided sacrifice.", "zh": "避免单方面牺牲，看谁先拿到更优解。", "vi": "Chia sẻ rủi ro sự nghiệp công bằng thay vì một phía hy sinh."}),
            ("C", "office_tower", "duo_split", "heart_cracked",
             {"en": "Prioritize my career city and test resilience", "zh": "留在当前城市深耕，接受距离考验", "vi": "Ưu tiên sự nghiệp tại chỗ và chấp nhận thử thách"},
             {"en": "Keep full career momentum even if distance strains the bond.", "zh": "守住事业上升期，哪怕感情面临现实拉扯。", "vi": "Giữ vững đà sự nghiệp dù khoảng cách gây áp lực lớn lên tình cảm."}),
        ],
    },
    {
        "id": "marry_pressure", "cat": "love", "order": 6, "duo": True, "mood": "dawn", "zone": "cafe_table", "prop": "heart_whole",
        "anim": ["hearth", {"time": "dawn", "obj": "dual_clock"}], "query": "28岁 催婚 找个条件合适但不够爱的人 结婚 后悔",
        "title": {"en": "Marry a stable 'right on paper' partner, or wait for real spark?", "zh": "面临催婚：选条件合适的稳定伴侣，还是继续等待真正心动？", "vi": "Áp lực kết hôn: chọn người ổn định 'đúng tiêu chuẩn' hay chờ đúng người?"},
        "blurb": {"en": "Family timelines are loud and your partner is reliable on paper, yet quiet doubts about emotional warmth refuse to fade.", "zh": "家里催婚节奏紧迫，眼前人条件稳妥，但内心对情感共鸣的隐隐不安始终挥之不去。", "vi": "Gia đình hối thúc và đối phương rất ổn định trên giấy tờ, nhưng cảm giác thiếu gắn kết thật sự vẫn luôn âm ỉ."},
        "paths": [
            ("A", "cafe_table", "duo_close", "heart_whole",
             {"en": "Give the stable relationship a real trial year", "zh": "坦诚沟通，共同试相处一年看磨合", "vi": "Thẳng thắn trò chuyện và thử gắn bó sâu một năm"},
             {"en": "Test whether warmth and partnership grow through shared life.", "zh": "在真实生活协作中检验感情能否升温。", "vi": "Kiểm chứng xem sự thấu hiểu có lớn dần qua cuộc sống chung không."}),
            ("B", "horizon_overlook", "duo_split", "heart_cracked",
             {"en": "Call off the timeline and stay single for now", "zh": "顶住家庭压力，拒绝将就式结婚", "vi": "Từ chối kết hôn gượng ép và cho bản thân thêm thời gian"},
             {"en": "Protect long-term emotional honesty at the cost of family friction.", "zh": "守住婚姻质量底线，独自承担外界眼光。", "vi": "Giữ sự trung thực với cảm xúc dù phải đối mặt áp lực gia đình."}),
            ("C", "home_desk", "duo_tension", "compass",
             {"en": "Pause marriage talk and expand my own life", "zh": "暂缓婚期讨论，先丰富个人圈层与独立性", "vi": "Tạm hoãn chuyện cưới để mở rộng cuộc sống riêng"},
             {"en": "Decouple self-worth from marriage deadlines before deciding.", "zh": "先把人生重心拉回自己，再做长期选择。", "vi": "Tách giá trị bản thân khỏi mốc tuổi kết hôn trước khi quyết định."}),
        ],
    },
    {
        "id": "couple_biz", "cat": "love", "order": 7, "duo": True, "mood": "day", "zone": "home_desk", "prop": "coin_stack",
        "anim": ["ledger", {"time": "day", "obj": "runway_ledger"}], "query": "情侣 婚前一起买房 一起创业 纠纷 真实经验",
        "title": {"en": "Co-buy a home or start a business with my partner before marriage?", "zh": "婚前和伴侣共同买房或合伙创业，还是先保持账目清晰？", "vi": "Mua nhà chung hoặc làm ăn cùng người yêu trước cưới, hay giữ tài chính riêng?"},
        "blurb": {"en": "Pooling money accelerates the dream, yet mixing love with equity and mortgages magnifies every disagreement.", "zh": "合资能立刻加速买房或创业梦想，但一旦把感情与股权房贷绑在一起，任何摩擦都会成倍放大。", "vi": "Góp chung vốn giúp đạt mục tiêu nhanh hơn, nhưng trộn lẫn tình yêu với tài sản lớn khiến mọi bất đồng trở nên nhạy cảm."},
        "paths": [
            ("A", "home_desk", "duo_close", "contract",
             {"en": "Pool funds with written ownership agreement", "zh": "合资推进，但签清书面产权与退出条款", "vi": "Góp vốn chung nhưng ký thỏa thuận sở hữu rõ ràng"},
             {"en": "Combine resources while protecting both sides legally.", "zh": "兼顾效率与底线，但谈条款可能引发短期尴尬。", "vi": "Tận dụng nguồn lực chung nhưng có rào chắn pháp lý minh bạch."}),
            ("B", "cafe_table", "duo_tension", "coin_stack",
             {"en": "Start with a small low-risk shared project first", "zh": "先用小额预算合做副业，测试合作默契", "vi": "Thử hợp tác dự án nhỏ trước để kiểm tra độ ăn ý"},
             {"en": "Observe how you both handle money stress before big assets.", "zh": "先在低成本试错里看清双方的金钱脾气。", "vi": "Quan sát cách cả hai xử lý áp lực tiền bạc trước khi xuống tiền lớn."}),
            ("C", "office_tower", "duo_split", "heart_cracked",
             {"en": "Keep major assets strictly separate", "zh": "坚持婚前各自买房理财，不混同资产", "vi": "Giữ tài sản lớn hoàn toàn độc lập trước hôn nhân"},
             {"en": "Eliminate financial entanglement even if partner feels hurt.", "zh": "彻底杜绝经济纠纷，但可能触发信任质疑。", "vi": "Tránh hoàn toàn rủi ro tài sản dù đối phương có thể chạnh lòng."}),
        ],
    },
    # ---- STUDY & EXAMS ----
    {
        "id": "phd_work", "cat": "study", "order": 8, "duo": False, "mood": "dawn", "zone": "campus_quad", "prop": "diploma",
        "anim": ["campus", {"time": "dawn", "obj": "thesis_volume"}], "query": "硕士毕业 读博 还是 直接工作 薪资 机会成本",
        "title": {"en": "Finished my Master's: commit to a 4-5 year PhD, or work now?", "zh": "硕士毕业：继续读博 4 到 5 年，还是立刻进入职场？", "vi": "Học xong thạc sĩ: nên học tiếp tiến sĩ 4-5 năm hay đi làm ngay?"},
        "blurb": {"en": "A PhD promises a higher long-term research ceiling, yet demands years of low stipend, advisor risk, and delayed earnings.", "zh": "读博可能换来更高的学术与研发上限，但意味着数年低补助、导师不确定性与错过的职场窗口。", "vi": "Bằng tiến sĩ mở ra trần nghiên cứu và lương dài hạn cao hơn, nhưng đánh đổi nhiều năm thu nhập thấp và rủi ro chọn giáo sư."},
        "paths": [
            ("A", "campus_quad", "solo", "diploma",
             {"en": "Commit directly to a funded PhD program", "zh": "直接攻读全奖博士，专注科研路线", "vi": "Học thẳng lên tiến sĩ có học bổng toàn phần"},
             {"en": "Maximize academic depth while accepting 4-5 years of modest pay.", "zh": "直奔科研与高校门槛，承担数年低收入周期。", "vi": "Tập trung chiều sâu nghiên cứu và chấp nhận 4-5 năm thu nhập khiêm tốn."}),
            ("B", "office_tower", "solo", "coin_stack",
             {"en": "Enter industry right after Master's", "zh": "立刻入职工业界，先赚现金与实战履历", "vi": "Đi làm ngay để tích lũy thu nhập và kinh nghiệm"},
             {"en": "Build real salary, savings, and market options immediately.", "zh": "立刻变现学历，但后续重返读博门槛变高。", "vi": "Có thu nhập và thăng tiến ngay, nhưng sau này khó quay lại học tiến sĩ."}),
            ("C", "home_desk", "solo", "laptop",
             {"en": "Work 1-2 years as RA / R&D engineer first", "zh": "先做 1 到 2 年科研助理或研发岗再定", "vi": "Làm trợ lý nghiên cứu hoặc kỹ sư R&D 1-2 năm rồi quyết"},
             {"en": "Test whether you genuinely enjoy research before a 5-year lock.", "zh": "用真实项目验证科研热情，同时攒下资金底气。", "vi": "Kiểm chứng đam mê nghiên cứu thật sự đồng thời tích lũy tài chính."}),
        ],
    },
    {
        "id": "civil_exam", "cat": "study", "order": 9, "duo": False, "mood": "day", "zone": "home_desk", "prop": "diploma",
        "anim": ["archive", {"time": "day", "obj": "thesis_volume"}], "query": "脱产考公 上岸 还是 先去私企工作 真实经历",
        "title": {"en": "Study full-time for civil/public exams, or take a private job?", "zh": "脱产一年全力考公考编，还是先去私企边工作边考？", "vi": "Nghỉ làm ôn thi công chức toàn thời gian, hay vừa đi làm vừa thi?"},
        "blurb": {"en": "Job stability is tempting in a tight market, yet a full year off work risks a resume gap if the exam odds miss.", "zh": "大环境波动让体制内稳定性极具吸引力，但脱产一年若未上岸，简历空窗与心理消耗不容小觑。", "vi": "Sự ổn định rất hấp dẫn khi thị trường khó khăn, nhưng nghỉ một năm ôn thi tiềm ẩn rủi ro khoảng trống CV nếu không đỗ."},
        "paths": [
            ("A", "home_desk", "solo", "diploma",
             {"en": "Go all-in full-time for one exam cycle", "zh": "脱产专心备考一个周期，设好止损线", "vi": "Ôn thi toàn thời gian một kỳ và đặt mốc dừng rõ ràng"},
             {"en": "Maximize exam score focus while absorbing 1 year of zero income.", "zh": "全力冲刺高分，承担一年零收入与空窗压力。", "vi": "Tối đa hóa điểm số nhưng chấp nhận một năm không thu nhập."}),
            ("B", "office_tower", "solo", "laptop",
             {"en": "Take a private job and study evenings", "zh": "先入职私企保现金流，利用业余备考", "vi": "Đi làm doanh nghiệp tư nhân và ôn thi buổi tối"},
             {"en": "Protect income and resume continuity at the cost of heavy fatigue.", "zh": "进退有据，但下班后坚持刷题极其考验意志。", "vi": "An toàn tài chính và CV nhưng rất mệt mỏi vào buổi tối."}),
            ("C", "transit_bridge", "solo", "compass",
             {"en": "Target state-backed enterprises & private roles", "zh": "放弃纯考公，主攻国企与稳健私企", "vi": "Bỏ thi công chức, nhắm vào doanh nghiệp lớn ổn định"},
             {"en": "Skip extreme exam competition while still seeking solid stability.", "zh": "绕开千军万马独木桥，换取更快职业起步。", "vi": "Tránh tỷ lệ chọi khắc nghiệt để bắt đầu sự nghiệp sớm hơn."}),
        ],
    },
    # ---- CAREER & WORK ----
    {
        "id": "ai_pivot", "cat": "career", "order": 10, "duo": False, "mood": "day", "zone": "office_tower", "prop": "laptop",
        "anim": ["studio", {"time": "day", "obj": "laptop_build"}], "query": "转行 AI 降薪 还是 留在原行业 真实体验",
        "title": {"en": "Take a pay cut to pivot into AI/tech, or stay in my stable track?", "zh": "降薪转行切入 AI 新赛道，还是留在熟悉的原行业吃老本？", "vi": "Chấp nhận giảm lương để chuyển sang ngành AI, hay ở lại nghề cũ ổn định?"},
        "blurb": {"en": "Your current industry feels stagnant while AI roles boom, yet starting junior again cuts pay and tests your ego.", "zh": "原行业增速放缓而 AI 赛道火热，但跨行重来意味着短期降薪与从零证明自己。", "vi": "Ngành cũ đang chững lại trong khi AI tăng trưởng mạnh, nhưng rẽ ngang đồng nghĩa với giảm thu nhập và học lại từ đầu."},
        "paths": [
            ("A", "office_tower", "solo", "laptop",
             {"en": "Accept a 25% pay cut for a hands-on AI role", "zh": "接受降薪直接切入一线 AI 实战岗位", "vi": "Chấp nhận giảm 25% lương để vào vị trí AI thực chiến"},
             {"en": "Steepest learning curve in exchange for tight monthly budget.", "zh": "成长速度最快，但短期现金流明显收紧。", "vi": "Học hỏi nhanh nhất nhưng ngân sách hàng tháng bị thu hẹp."}),
            ("B", "home_desk", "solo", "compass",
             {"en": "Become the AI champion inside my current industry", "zh": "留在原行业，主导内部 AI 提效项目", "vi": "Ở lại ngành cũ và dẫn dắt dự án ứng dụng AI nội bộ"},
             {"en": "Keep full salary while building domain+AI hybrid leverage.", "zh": "保住薪资与行业积累，用跨界优势突围。", "vi": "Giữ nguyên mức lương và tạo lợi thế kết hợp chuyên môn cũ với AI."}),
            ("C", "transit_bridge", "solo", "contract",
             {"en": "Build 3 public AI portfolio projects first", "zh": "用六个月业余做出硬核 AI 作品集再跳槽", "vi": "Dành 6 tháng làm dự án AI thực tế trước khi nhảy việc"},
             {"en": "Avoid blind pay cuts while proving real technical fluency.", "zh": "用作品谈薪，但下班后时间被彻底占满。", "vi": "Dùng sản phẩm thực để thương lượng lương nhưng mất hết thời gian rảnh."}),
        ],
    },
    {
        "id": "tier1_home", "cat": "career", "order": 11, "duo": False, "mood": "dusk", "zone": "transit_bridge", "prop": "suitcase",
        "anim": ["viaduct", {"time": "dusk", "obj": "keycard_lease"}], "query": "逃离一线城市 回二线老家 真实感受 后悔吗",
        "title": {"en": "Stay grinding in a megacity, or move to a livable Tier-2 city?", "zh": "继续在一线城市打拼，还是回二线或老家过松弛生活？", "vi": "Tiếp tục bám trụ thành phố lớn, hay về thành phố vừa/quê nhà sống dễ thở hơn?"},
        "blurb": {"en": "High rent and long commutes drain your weeks, yet leaving the hub shrinks industry choices and salary growth.", "zh": "高房租与长通勤不断消耗精力，但离开一线枢纽也可能面对岗位稀缺与人情圈子摩擦。", "vi": "Tiền thuê nhà cao và kẹt xe bào mòn năng lượng, nhưng rời đi đồng nghĩa cơ hội nghề nghiệp và mức lương thu hẹp."},
        "paths": [
            ("A", "office_tower", "solo", "coin_stack",
             {"en": "Stay 3 more years to maximize savings & title", "zh": "再拼三年攒够资本与职级再退", "vi": "Ở lại thêm 3 năm để tối đa hóa tiết kiệm và chức danh"},
             {"en": "Build financial escape velocity while absorbing city burnout.", "zh": "最大化储蓄与履历厚度，承受高压生活节奏。", "vi": "Tích lũy vốn mạnh nhất nhưng tiếp tục chịu áp lực đô thị."}),
            ("B", "cafe_table", "solo", "suitcase",
             {"en": "Relocate to a livable regional hub now", "zh": "果断迁往强二线城市，平衡收入与生活", "vi": "Chuyển sang thành phố vệ tinh dễ sống ngay năm nay"},
             {"en": "Lower rent and calmer evenings with a moderate salary drop.", "zh": "房租减半生活舒适，但跳槽选择面变窄。", "vi": "Chi phí sống giảm mạnh nhưng lựa chọn công ty ít hơn."}),
            ("C", "home_desk", "solo", "laptop",
             {"en": "Negotiate remote work before moving", "zh": "先谈远程办公，拿一线薪资住二线城市", "vi": "Đàm phán làm việc từ xa trước khi chuyển chỗ ở"},
             {"en": "Best financial ratio, though promotion visibility may dip.", "zh": "性价比最高，但可能面临边缘化与裁员风险。", "vi": "Tỷ lệ thu nhập/chi phí tốt nhất nhưng dễ bị xa rời trung tâm."}),
        ],
    },
    {
        "id": "toxic_boss", "cat": "career", "order": 12, "duo": True, "mood": "storm", "zone": "office_tower", "prop": "contract",
        "anim": ["office", {"time": "overcast", "obj": "offer_letter"}], "query": "裸辞 离开有毒老板 还是 骑驴找马 真实经历",
        "title": {"en": "Quit a high-paying burnout job now, or quiet-coast while searching?", "zh": "高薪但内耗严重：立刻裸辞止损，还是边摸鱼边骑驴找马？", "vi": "Việc lương cao nhưng sếp độc hại: nghỉ ngay hay cầm chừng tìm việc mới?"},
        "blurb": {"en": "Sunday dread is hurting your sleep and health, yet quitting without an offer weakens your bargaining power.", "zh": "每周日的焦虑已开始影响睡眠与健康，但没有下家就裸辞会削弱谈薪筹码并带来空窗焦虑。", "vi": "Cảm giác kiệt sức đang ảnh hưởng trực tiếp đến sức khỏe, nhưng nghỉ ngang không có việc mới làm yếu vị thế thương lượng."},
        "paths": [
            ("A", "horizon_overlook", "solo", "suitcase",
             {"en": "Resign cleanly now and recover for 30 days", "zh": "立刻体面裸辞，先休整一个月再面试", "vi": "Nghỉ việc dứt khoát và dành 30 ngày hồi phục"},
             {"en": "Stop mental damage immediately while burning savings runway.", "zh": "立刻止损身心消耗，但需独自面对求职周期。", "vi": "Dừng ngay tổn hại tinh thần nhưng phải tự gánh chi phí sinh hoạt."}),
            ("B", "office_tower", "duo_tension", "contract",
             {"en": "Set firm work boundaries and interview quietly", "zh": "停止过度内耗，准点下班悄悄面试", "vi": "Đặt ranh giới công việc rõ ràng và âm thầm phỏng vấn"},
             {"en": "Keep paychecks flowing while risking friction with your manager.", "zh": "保住现金流与谈薪底气，但需承受职场冷暴力。", "vi": "Giữ thu nhập và lợi thế đàm phán nhưng dễ va chạm với quản lý."}),
            ("C", "cafe_table", "duo_close", "compass",
             {"en": "Request an internal transfer to another team", "zh": "争取公司内部活水转岗，换老板不换平台", "vi": "Xin luân chuyển nội bộ sang đội ngũ khác"},
             {"en": "Keep tenure and benefits if politics allow a clean move.", "zh": "保留司龄与福利，但存在原老板卡人的风险。", "vi": "Giữ thâm niên và phúc lợi nếu quy trình nội bộ thuận lợi."}),
        ],
    },
    # ---- MONEY & INDEPENDENT LIVING ----
    {
        "id": "buy_rent", "cat": "money", "order": 13, "duo": True, "mood": "dawn", "zone": "night_apartment", "prop": "coin_stack",
        "anim": ["apartment", {"time": "dawn", "obj": "keycard_lease"}], "query": "掏空六个钱包 买房 背房贷 还是 租房理财 真实体验",
        "title": {"en": "Drain savings for a mortgage down payment, or rent and invest?", "zh": "掏空积蓄加父母支持上车买房，还是坚持租房保持现金自由？", "vi": "Dốc hết tiền tiết kiệm vay mua nhà, hay ở thuê và giữ dòng tiền linh hoạt?"},
        "blurb": {"en": "Owning brings security and family approval, yet a 30-year mortgage locks your monthly cashflow and career mobility.", "zh": "买房带来安稳感与家庭认可，但三十年月供会立刻锁死现金流与换城市换工作的自由度。", "vi": "Mua nhà mang lại cảm giác an cư, nhưng khoản vay dài hạn khóa chặt dòng tiền hàng tháng và sự tự do nghề nghiệp."},
        "paths": [
            ("A", "night_apartment", "duo_close", "coin_stack",
             {"en": "Buy a modest starter home within strict budget", "zh": "严控总价上车刚需小户型，留出应急金", "vi": "Mua căn hộ vừa túi tiền và giữ quỹ dự phòng"},
             {"en": "Build home stability without maxing out monthly debt.", "zh": "获得居住安稳，但通勤或面积需要妥协。", "vi": "Có chỗ ở ổn định mà không quá tải nợ, dù phải thỏa hiệp vị trí."}),
            ("B", "home_desk", "solo", "laptop",
             {"en": "Rent smartly and invest the down payment", "zh": "继续租房，把首付款稳健配置并保持流动性", "vi": "Tiếp tục ở thuê và đầu tư khoản vốn trả trước"},
             {"en": "Keep full career freedom while facing rent and family pressure.", "zh": "现金充裕进退自如，但需承受长辈劝说与搬家烦扰。", "vi": "Giữ trọn tự do tài chính nhưng chịu áp lực từ gia đình và việc chuyển nhà."}),
            ("C", "transit_bridge", "duo_tension", "contract",
             {"en": "Wait 24 months while growing income & savings", "zh": "暂缓两年，优先提升主业收入与首付比例", "vi": "Chờ thêm 24 tháng để tăng thu nhập và tỷ lệ vốn tự có"},
             {"en": "Avoid rushing into high leverage while market prices shift.", "zh": "降低杠杆风险，但需承受市场波动的不确定性。", "vi": "Giảm áp lực vay nợ nhưng phải chấp nhận biến động giá nhà."}),
        ],
    },
    {
        "id": "family_support", "cat": "money", "order": 14, "duo": True, "mood": "dusk", "zone": "cafe_table", "prop": "coin_stack",
        "anim": ["ledger", {"time": "dusk", "obj": "runway_ledger"}], "query": "补贴原生家庭 给父母打钱 界限感 压力 真实",
        "title": {"en": "Carry heavy monthly support for family, or set firm money boundaries?", "zh": "持续贴补原生家庭，还是设定清晰边界先攒自己的未来？", "vi": "Gánh nặng gửi tiền hỗ trợ gia đình hàng tháng: tiếp tục hay đặt giới hạn?"},
        "blurb": {"en": "You love your family deeply, yet open-ended monthly transfers are emptying your emergency fund and straining your partner.", "zh": "你深爱家人，但无上限的月度补贴正在掏空你的应急储备，也让自己的小家与未来捉襟见肘。", "vi": "Bạn rất thương gia đình, nhưng việc chu cấp không giới hạn đang làm cạn quỹ dự phòng và gây căng thẳng cho tương lai riêng."},
        "paths": [
            ("A", "cafe_table", "duo_close", "coin_stack",
             {"en": "Set a fixed monthly cap plus emergency rule", "zh": "定下固定月度额度，明确非紧急不追加", "vi": "Đặt hạn mức cố định hàng tháng và quy tắc khẩn cấp"},
             {"en": "Support parents sustainably without draining your own future.", "zh": "细水长流地尽孝，同时守住个人储蓄底线。", "vi": "Hỗ trợ gia đình bền vững mà vẫn bảo vệ được tương lai cá nhân."}),
            ("B", "night_apartment", "duo_tension", "heart_whole",
             {"en": "Help them restructure expenses & insurance first", "zh": "帮父母配齐基础医保并梳理家庭开支", "vi": "Giúp gia đình mua bảo hiểm và cơ cấu lại chi tiêu"},
             {"en": "Prevent catastrophic bills while easing recurring cash drain.", "zh": "先堵住大病等黑天鹅漏洞，减少盲目补贴。", "vi": "Chặn rủi ro lớn về y tế thay vì chỉ gửi tiền mặt ngắn hạn."}),
            ("C", "transit_bridge", "duo_split", "heart_cracked",
             {"en": "Pause transfers until my own safety net is built", "zh": "坦诚说明处境，暂缓贴补先稳住自己", "vi": "Thẳng thắn chia sẻ khó khăn và tạm dừng chu cấp"},
             {"en": "Rebuild personal solvency at the cost of intense family guilt.", "zh": "迅速恢复个人财务健康，但短期面临剧烈家庭摩擦。", "vi": "Nhanh chóng ổn định tài chính cá nhân nhưng đối mặt cảm giác áy náy."}),
        ],
    },
    {
        "id": "freelance_leap", "cat": "money", "order": 15, "duo": False, "mood": "day", "zone": "home_desk", "prop": "laptop",
        "anim": ["studio", {"time": "day", "obj": "laptop_build"}], "query": "副业收入超过主业 辞职做自由职业 自媒体 真实体验",
        "title": {"en": "Turn a growing side hustle into full-time solo work, or stay hybrid?", "zh": "副业接近主业收入：辞职做全职自由职业，还是继续双轨？", "vi": "Thu nhập tay trái tăng mạnh: nghỉ việc làm tự do toàn thời gian hay giữ cả hai?"},
        "blurb": {"en": "Client work and creative income are thriving, yet going solo means zero paid leave, volatile months, and self-funded benefits.", "zh": "副业与接单势头正好，但转为自由职业意味着告别五险一金、面对淡季波动与独自揽客。", "vi": "Công việc tự do đang có thu nhập tốt, nhưng nghỉ việc chính đồng nghĩa tự lo bảo hiểm và đối mặt tháng ít khách."},
        "paths": [
            ("A", "home_desk", "solo", "laptop",
             {"en": "Go full-time solo once 12-month buffer is saved", "zh": "攒够 12 个月生活费后正式全职单飞", "vi": "Làm tự do toàn thời gian sau khi có quỹ dự phòng 12 tháng"},
             {"en": "Unlock full creative focus with a real cash cushion.", "zh": "释放全部精力放大个人品牌，底气更足。", "vi": "Toàn tâm phát triển thương hiệu cá nhân với lớp đệm tài chính an toàn."}),
            ("B", "office_tower", "solo", "coin_stack",
             {"en": "Keep day job and raise freelance rates", "zh": "保留主业兜底，给副业提价筛选优质客户", "vi": "Giữ việc chính và tăng giá dịch vụ để lọc khách chất lượng"},
             {"en": "Enjoy dual income stability while capping personal free time.", "zh": "双份收入最稳健，但几乎没有完整周末。", "vi": "Hai nguồn thu ổn định nhưng gần như không còn cuối tuần nghỉ ngơi."}),
            ("C", "cafe_table", "duo_close", "contract",
             {"en": "Negotiate a 4-day workweek or retainer anchor", "zh": "先签长期月度顾问客户再减少主业工时", "vi": "Ký hợp đồng khách hàng cố định hàng tháng trước khi giảm giờ làm"},
             {"en": "Smooth out solo income volatility before burning bridges.", "zh": "先锁定稳定基本盘，降低单飞后的收入焦虑。", "vi": "Khóa nguồn thu nền tảng ổn định trước khi rời công việc chính."}),
        ],
    },
    # ---- STARTUP & VENTURE ----
    {
        "id": "join_early", "cat": "startup", "order": 16, "duo": True, "mood": "day", "zone": "office_tower", "prop": "contract",
        "anim": ["boardroom", {"time": "day", "obj": "term_sheet"}], "query": "加入朋友的初创公司 拿期权 还是 去大厂 真实经历",
        "title": {"en": "Join a friend's early-stage startup for equity, or take a big-tech offer?", "zh": "加入朋友的早期创业公司拿期权，还是接受大厂成熟岗位？", "vi": "Vào startup của bạn thân lấy cổ phần, hay nhận offer tập đoàn lớn?"},
        "blurb": {"en": "Your friend promises founding scope and equity upside, yet mixing friendship with fragile startup cashflow is a high-stakes bet.", "zh": "朋友许诺核心头衔与早期期权，但把友情与高风险初创现金流绑在一起是一场高波动博弈。", "vi": "Bạn thân hứa hẹn vai trò cốt lõi và cổ phần, nhưng gắn tình bạn với rủi ro dòng tiền startup là ván cược lớn."},
        "paths": [
            ("A", "cafe_table", "duo_close", "contract",
             {"en": "Join the friend's startup with clear vesting", "zh": "签清归属条款与现金底薪后正式加入", "vi": "Gia nhập startup của bạn với hợp đồng cổ phần minh bạch"},
             {"en": "Maximum ownership and growth if product-market fit lands.", "zh": "一旦跑通回报巨大，但随时可能承受发薪危机。", "vi": "Cơ hội bứt phá lớn nếu sản phẩm thành công, nhưng rủi ro dòng tiền cao."}),
            ("B", "office_tower", "duo_tension", "coin_stack",
             {"en": "Take the big-company offer and advise evenings", "zh": "去大厂拿稳薪资，业余以顾问身份帮朋友", "vi": "Nhận việc tập đoàn lớn và cố vấn ngoài giờ cho bạn"},
             {"en": "Protect income and friendship while missing founding upside.", "zh": "保住薪水与友情边界，但无法深度参与核心决策。", "vi": "An toàn tài chính và giữ tình bạn nhưng không có cổ phần lớn."}),
            ("C", "home_desk", "duo_split", "compass",
             {"en": "Run a 60-day paid sprint together before deciding", "zh": "先合作两个月小项目，检验共事风格再拍板", "vi": "Hợp tác thử 60 ngày trước khi quyết định nghỉ việc"},
             {"en": "Test whether you work well as teammates before risking friendship.", "zh": "先看清工作理念是否契合，避免直接翻脸。", "vi": "Kiểm chứng độ hợp nhau trong công việc trước khi đánh đổi tình bạn."}),
        ],
    },
    {
        "id": "brick_cafe", "cat": "startup", "order": 17, "duo": False, "mood": "dawn", "zone": "cafe_table", "prop": "coin_stack",
        "anim": ["studio", {"time": "dawn", "obj": "runway_ledger"}], "query": "攒钱开咖啡店 独立小店 真实亏损 经验",
        "title": {"en": "Open my dream independent cafe/studio, or test pop-ups first?", "zh": "用积蓄开一家理想中的独立咖啡馆或工作室，还是先做快闪试水？", "vi": "Dùng tiền tiết kiệm mở quán cà phê/studio mơ ước, hay thử mô hình pop-up trước?"},
        "blurb": {"en": "Running your own physical space sounds liberating, yet rent, renovation sunk costs, and daily foot-traffic math are unforgiving.", "zh": "拥有一家属于自己的实体小店很迷人，但房租押金、装修沉没成本与日均客流账本极其残酷。", "vi": "Sở hữu không gian riêng rất truyền cảm hứng, nhưng tiền mặt bằng, chi phí sửa sang và bài toán lưu lượng khách cực kỳ khắc nghiệt."},
        "paths": [
            ("A", "cafe_table", "solo", "coin_stack",
             {"en": "Sign a lease and launch the full shop", "zh": "租下理想铺面，直接打造完整实体店", "vi": "Thuê mặt bằng và mở quán hoàn chỉnh ngay"},
             {"en": "Full brand experience immediately with heavy upfront sunk cost.", "zh": "一步到位呈现审美，但装修与租金立刻锁定资金。", "vi": "Tạo trải nghiệm thương hiệu trọn vẹn nhưng chôn vốn ban đầu rất lớn."}),
            ("B", "transit_bridge", "solo", "compass",
             {"en": "Run weekend pop-ups & shared-space tests first", "zh": "先做周末市集与共享空间快闪，验证复购", "vi": "Chạy pop-up cuối tuần và chia sẻ không gian trước"},
             {"en": "Validate real repeat buyers at 10% of the capital risk.", "zh": "用极低成本验证真实客群，但初期规模受限。", "vi": "Kiểm chứng khách hàng quay lại với chỉ 10% rủi ro vốn."}),
            ("C", "home_desk", "solo", "laptop",
             {"en": "Work 3 months inside a busy cafe first", "zh": "先去成熟盈利小店打工三个月摸清供应链", "vi": "Đi làm thực tế 3 tháng tại một quán đông khách trước"},
             {"en": "Learn real waste, staffing, and margin math on someone else's dime.", "zh": "零成本摸透损耗与排班，避免新手交巨额学费。", "vi": "Học bài toán vận hành, nhân sự và biên lợi nhuận mà không mất vốn."}),
        ],
    },
    # ---- LIFE RESET & FAMILY ----
    {
        "id": "gap_reset", "cat": "life", "order": 18, "duo": False, "mood": "dawn", "zone": "horizon_overlook", "prop": "compass",
        "anim": ["horizon", {"time": "dawn", "obj": "compass_node"}], "query": "工作几年 间隔半年 Gap Year 休息 恢复 找工作 真实",
        "title": {"en": "Take a 6-month sabbatical to heal burnout, or push to promotion?", "zh": "工作倦怠期：休半年间隔期重启状态，还是咬牙冲完这次晋升？", "vi": "Kiệt sức công việc: nghỉ 6 tháng tái tạo năng lượng hay cố thêm để lên chức?"},
        "blurb": {"en": "You are one cycle away from a title bump, yet your focus and joy have flatlined after years of nonstop sprint.", "zh": "距离晋升只差最后一个周期，但连年高压已经让你的专注力与生活热情降到谷底。", "vi": "Bạn chỉ còn cách đợt thăng chức một bước ngắn, nhưng sự mệt mỏi tích tụ đã khiến tinh thần cạn kiệt."},
        "paths": [
            ("A", "horizon_overlook", "solo", "compass",
             {"en": "Take a structured 6-month sabbatical now", "zh": "立刻启动有预算规划的半年间隔期", "vi": "Nghỉ 6 tháng có kế hoạch tài chính rõ ràng"},
             {"en": "Restore health and clarity while accepting re-entry friction.", "zh": "彻底修复精力与方向感，但需面对重返求职时的盘问。", "vi": "Phục hồi sức khỏe và định hướng nhưng phải giải thích khoảng trống CV."}),
            ("B", "office_tower", "solo", "contract",
             {"en": "Push through the promotion cycle, then take leave", "zh": "冲完晋升拿到新头衔，再申请长假或换岗", "vi": "Cố hoàn thành đợt thăng chức rồi mới nghỉ dài"},
             {"en": "Lock in stronger resume leverage if your health holds out.", "zh": "带着更高职级离开更从容，但透支风险极高。", "vi": "Giữ vị thế CV mạnh hơn nhưng đối mặt nguy cơ kiệt sức nặng."}),
            ("C", "home_desk", "solo", "laptop",
             {"en": "Negotiate a 1-month unpaid reset without quitting", "zh": "不辞职，向公司申请一个月无薪休整", "vi": "Xin nghỉ không lương 1 tháng để hồi phục mà không nghỉ việc"},
             {"en": "Low-risk breather without breaking employment continuity.", "zh": "保住岗位与连续性，但可能无法彻底解决根源问题。", "vi": "Giảm rủi ro mất việc nhưng có thể chưa giải quyết tận gốc vấn đề."}),
        ],
    },
    {
        "id": "aging_parents", "cat": "life", "order": 19, "duo": True, "mood": "dusk", "zone": "night_apartment", "prop": "heart_whole",
        "anim": ["apartment", {"time": "dusk", "obj": "dual_clock"}], "query": "独生子女 父母变老 回老家陪伴 还是 留在大城市 真实",
        "title": {"en": "Move back closer to aging parents, or stay where my career thrives?", "zh": "父母渐渐年迈：回到身边陪伴，还是留在远方继续事业发展？", "vi": "Cha mẹ ngày càng lớn tuổi: chuyển về gần chăm sóc hay ở lại nơi sự nghiệp phát triển?"},
        "blurb": {"en": "A recent health scare made the distance suddenly feel huge, yet returning home reshapes your career and partner's plans.", "zh": "一次突发体检警报让你突然意识到距离之远，但立刻返乡会彻底改写你的事业与伴侣生活。", "vi": "Một lần cha mẹ ốm khiến khoảng cách địa lý trở nên nặng nề, nhưng về quê sẽ thay đổi hoàn toàn sự nghiệp và kế hoạch riêng."},
        "paths": [
            ("A", "night_apartment", "duo_close", "heart_whole",
             {"en": "Relocate within 2 hours of my parents", "zh": "迁回距父母两小时车程内的区域中心城市", "vi": "Chuyển về thành phố cách nhà cha mẹ trong vòng 2 giờ"},
             {"en": "Be reachable for real emergencies while keeping mid-sized job options.", "zh": "兼顾突发照护与职场空间，但薪资天花板下降。", "vi": "Kịp thời chăm sóc khi cần mà vẫn giữ được cơ hội việc làm khá."}),
            ("B", "office_tower", "duo_tension", "coin_stack",
             {"en": "Stay in the hub and build a strong care fund", "zh": "留在事业高地，用更高收入为父母建医疗照护网", "vi": "Ở lại thành phố lớn và xây quỹ y tế chăm sóc tốt nhất"},
             {"en": "Maximize financial care capacity while carrying emotional distance.", "zh": "经济托底能力最强，但难解日常陪伴缺失的愧疚。", "vi": "Đảm bảo tài chính tốt nhất nhưng luôn day dứt vì ở xa."}),
            ("C", "cafe_table", "duo_close", "suitcase",
             {"en": "Invite parents to live nearby part of the year", "zh": "探索接父母来身边阶段性同住或邻近居住", "vi": "Đón cha mẹ lên sống gần một phần thời gian trong năm"},
             {"en": "Keep career intact while testing intergenerational living friction.", "zh": "保住工作平台，但需要面对两代人生活习惯磨合。", "vi": "Giữ nguyên sự nghiệp nhưng cần giải quyết khác biệt lối sống hai thế hệ."}),
        ],
    },
    {
        "id": "late_bloom", "cat": "life", "order": 20, "duo": False, "mood": "dawn", "zone": "campus_quad", "prop": "compass",
        "anim": ["horizon", {"time": "dawn", "obj": "compass_node"}], "query": "28岁 30岁 跨行重来 重新读书 真实经历 后悔吗",
        "title": {"en": "Restart from zero in a new craft after 28, or optimize my current path?", "zh": "28 岁后推倒重来学一门全新手艺，还是优化现有赛道？", "vi": "Sau tuổi 28: bắt đầu lại từ đầu ở lĩnh vực mới hay tối ưu con đường hiện tại?"},
        "blurb": {"en": "Peers are climbing familiar ladders while you feel drawn to a totally different craft, fearing both sunk cost and lifelong regret.", "zh": "同龄人都在熟悉轨道上稳步晋升，你却对全新领域念念不忘，既怕沉没成本又怕遗憾终生。", "vi": "Bạn bè đều đang thăng tiến ổn định, còn bạn lại khao khát rẽ sang lĩnh vực mới, vừa sợ mất công sức cũ vừa sợ hối tiếc cả đời."},
        "paths": [
            ("A", "campus_quad", "solo", "diploma",
             {"en": "Commit to a focused 12-month reskilling leap", "zh": "用十二个月专注系统重学，正式切换赛道", "vi": "Dành 12 tháng học bài bản và chuyển hướng dứt khoát"},
             {"en": "Give your true interest a real shot while absorbing startup-level pay.", "zh": "给内心热爱一次真正机会，承受短期身份落差。", "vi": "Cho đam mê cơ hội thật sự nhưng chấp nhận thu nhập khởi điểm lại."}),
            ("B", "home_desk", "solo", "laptop",
             {"en": "Test the new craft through nights & paid micro-gigs", "zh": "先用一年业余接小单，确认热爱经得起商业考验", "vi": "Thử sức buổi tối bằng các dự án nhỏ có trả phí trong 1 năm"},
             {"en": "Separate genuine vocation from escapism without losing income.", "zh": "零风险验证是真热爱还是逃避现状，但节奏很累。", "vi": "Kiểm chứng đó là đam mê thật hay chỉ là muốn trốn việc cũ."}),
            ("C", "office_tower", "solo", "coin_stack",
             {"en": "Stay in my current field and redesign my role", "zh": "留在原领域，把精力转向更具创造力的细分方向", "vi": "Ở lại ngành cũ nhưng xoay sang mảng sáng tạo hơn"},
             {"en": "Compound 6+ years of existing leverage instead of resetting to zero.", "zh": "放大既有筹码，避免从零起步的漫长爬坡。", "vi": "Tận dụng lợi thế nhiều năm kinh nghiệm thay vì quay về vạch xuất phát."}),
        ],
    },
]

def build_indicators(lang, is_love):
    if is_love:
        defs = [
            ("bond", "heart", {"en": "Emotional Bond", "zh": "情感连接", "vi": "Gắn kết tình cảm"}),
            ("trust", "users", {"en": "Mutual Trust", "zh": "信任与共识", "vi": "Niềm tin chung"}),
            ("money", "wallet", {"en": "Financial Safety", "zh": "财务安全感", "vi": "An toàn tài chính"}),
            ("autonomy", "door", {"en": "Personal Space", "zh": "个人边界", "vi": "Tự do cá nhân"}),
            ("wellbeing", "clock", {"en": "Peace of Mind", "zh": "内心平静度", "vi": "Bình an tinh thần"}),
        ]
    else:
        defs = [
            ("cash", "wallet", {"en": "Cash Buffer", "zh": "资金缓冲", "vi": "Dự phòng tài chính"}),
            ("momentum", "trending", {"en": "Progress", "zh": "核心进展", "vi": "Đà tiến triển"}),
            ("readiness", "briefcase", {"en": "Readiness", "zh": "能力筹码", "vi": "Độ sẵn sàng"}),
            ("network", "users", {"en": "Support & Trust", "zh": "人脉与支持", "vi": "Mạng lưới & Tin cậy"}),
            ("wellbeing", "heart", {"en": "Wellbeing", "zh": "身心余量", "vi": "Sức khỏe tinh thần"}),
        ]
    return [{"id": i, "label": lab[lang], "icon": ic, "hint": lab[lang], "start": 50} for i, ic, lab in defs]

def build_profile(lang, is_love):
    if is_love:
        return [
            {"id": "cushion", "type": "select", "default": "med",
             "label": {"en": "Your personal financial cushion", "zh": "你当前的个人储蓄底气", "vi": "Quỹ dự phòng cá nhân hiện tại"}[lang],
             "why": {"en": "Shapes how much financial friction you can absorb calmly.", "zh": "决定你在面对金钱分歧时的回旋余地。", "vi": "Ảnh hưởng mức độ chịu áp lực khi phát sinh bất đồng tài chính."}[lang],
             "options": [
                 ["low", {"en": "Tight (under 3 months)", "zh": "偏紧（不足 3 个月）", "vi": "Eo hẹp (dưới 3 tháng)"}[lang]],
                 ["med", {"en": "Moderate (3 to 9 months)", "zh": "中等（3 到 9 个月）", "vi": "Trung bình (3 đến 9 tháng)"}[lang]],
                 ["high", {"en": "Comfortable (9+ months)", "zh": "充裕（9 个月以上）", "vi": "Thoải mái (trên 9 tháng)"}[lang]],
             ]},
            {"id": "talk_style", "type": "select", "default": "open",
             "label": {"en": "How openly do you two discuss hard money or future topics?", "zh": "你们平时谈论金钱与未来分歧的坦诚度？", "vi": "Hai người cởi mở thế nào khi nói chuyện tiền bạc và tương lai?"}[lang],
             "why": {"en": "Shifts how quickly hidden resentment surfaces.", "zh": "直接影响后续沟通中的推拉与反弹力度。", "vi": "Quyết định tốc độ bộc phát mâu thuẫn ngầm."}[lang],
             "options": [
                 ["avoid", {"en": "Usually avoid until it boils over", "zh": "习惯回避，直到忍不住爆发", "vi": "Thường né tránh đến khi bùng nổ"}[lang]],
                 ["open", {"en": "Can talk, though it gets tense", "zh": "可以聊，但容易气氛紧张", "vi": "Có thể nói nhưng dễ căng thẳng"}[lang]],
                 ["calm", {"en": "Calm and structured together", "zh": "能冷静对齐事实与数字", "vi": "Bình tĩnh cùng phân tích con số"}[lang]],
             ]},
        ]
    return [
        {"id": "cushion", "type": "select", "default": "med",
         "label": {"en": "Savings cushion right now", "zh": "当前的个人资金缓冲", "vi": "Quỹ dự phòng tài chính hiện tại"}[lang],
         "why": {"en": "Calibrates how much risk and transition time you can carry.", "zh": "影响你能承受的过渡周期与试错成本。", "vi": "Hiệu chỉnh mức rủi ro và thời gian chuyển đổi bạn có thể gánh."}[lang],
         "options": [
             ["low", {"en": "Thin (under 3 months)", "zh": "偏薄（不足 3 个月）", "vi": "Mỏng (dưới 3 tháng)"}[lang]],
             ["med", {"en": "Moderate (3 to 9 months)", "zh": "中等（3 到 9 个月）", "vi": "Trung bình (3 đến 9 tháng)"}[lang]],
             ["high", {"en": "Strong (9+ months)", "zh": "充裕（9 个月以上）", "vi": "Vững vàng (trên 9 tháng)"}[lang]],
         ]},
        {"id": "support", "type": "select", "default": "mixed",
         "label": {"en": "Support from people close to you", "zh": "身边亲友或伴侣对这件事的态度", "vi": "Thái độ của gia đình hoặc người thân với quyết định này"}[lang],
         "why": {"en": "Shapes emotional backing and external pushback during tough months.", "zh": "影响低谷期的情绪支持与外界阻力。", "vi": "Ảnh hưởng điểm tựa tinh thần và áp lực bên ngoài ở giai đoạn khó."}[lang],
         "options": [
             ["skeptic", {"en": "Skeptical or worried", "zh": "偏担忧或反对", "vi": "Lo lắng hoặc phản đối"}[lang]],
             ["mixed", {"en": "Mixed, waiting for proof", "zh": "观望，等你拿出结果", "vi": "Nửa ủng hộ nửa chờ kết quả"}[lang]],
             ["back", {"en": "Fully supportive", "zh": "全力支持", "vi": "Ủng hộ hết mình"}[lang]],
         ]},
    ]

def build_events_for_case(spec, lang, inds, ev_ids):
    is_love = spec["duo"]
    k0, k1, k2, k3, k4 = [x["id"] for x in inds]
    events = {}
    chapters = [
        {"en": "Month 1 · Opening Move", "zh": "第 1 个月 · 破局起步", "vi": "Tháng 1 · Bước khởi đầu"},
        {"en": "Month 3 · First Real Pushback", "zh": "第 3 个月 · 首次现实摩擦", "vi": "Tháng 3 · Va chạm thực tế đầu tiên"},
        {"en": "Month 6 · Hidden Cost Surfaces", "zh": "第 6 个月 · 隐性代价浮现", "vi": "Tháng 6 · Cái giá ẩn lộ diện"},
        {"en": "Month 9 · Turning Point", "zh": "第 9 个月 · 关键转折点", "vi": "Tháng 9 · Bước ngoặt quyết định"},
        {"en": "Month 12 · Year-One Reckoning", "zh": "第 12 个月 · 一年节点复盘", "vi": "Tháng 12 · Tổng kết năm đầu tiên"},
    ]
    zones_seq = [spec["zone"], "transit_bridge", "cafe_table" if is_love else "office_tower", "night_apartment", "horizon_overlook"]
    moods_seq = ["dawn", "day", "dusk", "storm", "dawn"]

    for p_id, p_zone, p_actor, p_prop, p_title, p_sum in spec["paths"]:
        for step in range(5):
            eid = f"{p_id.lower()}{step+1}"
            nxt = "@end" if step == 4 else f"{p_id.lower()}{step+2}"
            z = p_zone if step == 0 else zones_seq[step]
            m = moods_seq[step]
            actor = p_actor if step == 0 else ("duo_tension" if (is_love and step in (1, 2)) else ("duo_split" if (is_love and step == 3 and p_id == "C") else p_actor))
            prop = p_prop if step == 0 else ("heart_cracked" if actor == "duo_split" else ("heart_whole" if actor == "duo_close" else spec["prop"]))
            ev_ref = [ev_ids[step % len(ev_ids)]] if ev_ids else []

            if lang == "zh":
                titles = [f"启动：{p_title['zh']}", "现实反弹超出预期", "预算与精力的双重拉扯", "关键分歧摆上桌面", "一年后的真实落点"]
                narrs = [
                    f"你正式踏上「{p_title['zh']}」这条路。头几周新鲜感很快过去，真实的资源约束与周围人的真实反应开始逐一浮现。",
                    "事情并没有按理想剧本推进。原本以为能轻松对齐的关键环节出现阻力，对方的真实底线和现实成本比想象中更硬。",
                    "进入半年节点，隐性消耗开始显现：持续的压力正在挤压你的日常余量，你必须决定是加码投入还是及时止损调整。",
                    "一个无法回避的转折摆在面前：继续坚持需要付出更高代价，而妥协或转向则会改变你最初的期待。",
                    "十二个月过去，前期的每一次权衡已经沉淀为真实结果。你准备为这一阶段的抉择做最后一次定调。",
                ]
                prompts = ["这一步你优先守住什么？", "面对意外阻力，你如何回应？", "隐性代价浮现后，你打算怎么调节奏？", "在这个关键转折点，你的决定是？", "面对最终权衡，你选择哪种收束方式？"]
                c_labels = [
                    ("正面沟通并明确底线", "稳住长期共识，但短期气氛明显紧张", "坦诚谈判换来清晰边界", "对方起初感到错愕，但在冷静后承认了你的底线，双方重新校准了现实预期。"),
                    ("先加码投入冲出结果", "短期进展最快，但资金或身心明显透支", "高强度推进撕开突破口", "你靠额外投入拿到了可见进展，但连续紧绷让精力与情绪缓冲明显下滑。"),
                    ("暂缓节奏保留备选方案", "守住安全下限，但错失部分窗口期", "稳健对冲化解突发冲击", "你没有盲目硬顶，靠预留方案稳住了局面，只是推进速度比原计划慢了一拍。"),
                ]
                why_t = "多数人在这条路径上低估了第三到第六个月的隐性摩擦与人际反弹。"
            elif lang == "vi":
                titles = [f"Khởi đầu: {p_title['vi']}", "Phản ứng thực tế ngoài dự tính", "Áp lực ngầm bắt đầu lộ rõ", "Bước ngoặt khó tránh", "Điểm chốt sau một năm"]
                narrs = [
                    f"Bạn chính thức bước vào hướng \"{p_title['vi']}\". Sự hào hứng ban đầu qua nhanh khi những ràng buộc thực tế và phản ứng từ người xung quanh hiện rõ.",
                    "Mọi thứ không diễn ra suôn sẻ như kế hoạch trên giấy. Một nút thắt quan trọng bất ngờ gặp lực cản khiến bạn phải đối mặt trực diện với giới hạn thực tế.",
                    "Sau nửa năm, cái giá ẩn bắt đầu bào mòn sức bền và tài chính. Bạn cần quyết định nên đẩy mạnh hơn nữa hay điều chỉnh lại nhịp độ.",
                    "Một ngã rẽ lớn xuất hiện: đi tiếp đòi hỏi cái giá cao hơn dự kiến, còn thay đổi chiến lược sẽ làm lệch mục tiêu ban đầu.",
                    "Mười hai tháng trôi qua, mọi đánh đổi trước đó đã tạo thành kết quả cụ thể. Bạn chọn cách khép lại chặng đường này ra sao?",
                ]
                prompts = ["Bước đầu này bạn ưu tiên giữ điều gì?", "Trước lực cản bất ngờ, bạn phản ứng ra sao?", "Khi áp lực tăng lên, bạn điều chỉnh thế nào?", "Ở bước ngoặt này, bạn chọn hướng nào?", "Bạn chốt lại giai đoạn này theo cách nào?"]
                c_labels = [
                    ("Nói thẳng giới hạn và thương lượng rõ", "Giữ được sự minh bạch lâu dài nhưng dễ căng thẳng trước mắt", "Đối thoại thẳng thắn tạo ranh giới mới", "Phản ứng ban đầu khá gay gắt, nhưng sau khi bình tĩnh lại mọi thứ trở nên rõ ràng và thực tế hơn."),
                    ("Dồn thêm nguồn lực để bứt phá ngay", "Tạo đà tiến nhanh nhưng bào mòn tài chính và sức khỏe", "Nỗ lực cao tạo bước tiến rõ rệt", "Bạn tạo được kết quả cụ thể sớm hơn dự kiến, đổi lại sự mệt mỏi và áp lực chi phí tăng vọt."),
                    ("Giảm tốc độ và giữ phương án dự phòng", "Bảo vệ mức an toàn nhưng chấp nhận tiến chậm hơn", "Nhịp đi chắc chắn tránh được cú sốc lớn", "Bạn không mạo hiểm tất tay nên giữ được thế chủ động, dù cơ hội bứt phá đến chậm hơn."),
                ]
                why_t = "Phần lớn người đi hướng này thường đánh giá thấp ma sát cảm xúc và chi phí ẩn từ tháng thứ ba đến tháng thứ sáu."
            else:
                titles = [f"Opening: {p_title['en']}", "Unexpected real-world pushback", "Hidden costs start compounding", "The unavoidable turning point", "Twelve-month reckoning"]
                narrs = [
                    f"You step onto \"{p_title['en']}\". Initial momentum fades quickly as concrete resource limits and honest reactions from people around you surface.",
                    "Reality pushes back harder than planned. An assumption you counted on hits resistance, exposing sharper financial or interpersonal friction.",
                    "Six months in, hidden wear compounds across your energy and savings. You must decide whether to double down or recalibrate.",
                    "A defining pivot arrives: pushing forward demands a steeper price, while pulling back reshapes what you originally hoped for.",
                    "A full year has passed and earlier trade-offs have hardened into real outcomes. How do you close this chapter?",
                ]
                prompts = ["What do you protect first here?", "How do you answer the pushback?", "How do you adjust under rising strain?", "What is your call at this turning point?", "How do you close out year one?"]
                c_labels = [
                    ("Set explicit boundaries and renegotiate", "Protects long-term clarity at the cost of immediate tension", "Candid reset clarifies real terms", "Initial friction spikes, yet putting real numbers and expectations on the table prevents deeper resentment."),
                    ("Double down to force a breakthrough", "Fastest visible progress, but strains cash and energy", "Heavy push unlocks concrete traction", "Extra effort delivers tangible results quickly, though exhaustion and financial pressure climb noticeably."),
                    ("Slow down and protect your backup plan", "Preserves your safety floor while giving up speed", "Measured pace absorbs the shock", "Keeping a safety margin shields you from the worst downside, even if momentum slows."),
                ]
                why_t = "Most people on this path underestimate the hidden emotional and financial friction between months three and six."

            choices = []
            delta_sets = [
                {k1: 7, k2: 4, k4: -4},
                {k1: 9, k0: -7, k4: -6},
                {k0: 6, k4: 5, k1: -4},
            ]
            c_actors = [
                "duo_tension" if is_love else "solo",
                "duo_close" if is_love else "solo",
                "duo_split" if is_love else "solo",
            ]
            c_props = [
                "contract" if not is_love else "heart_whole",
                spec["prop"],
                "heart_cracked" if is_love else "compass",
            ]
            for j in range(3):
                lbl, trd, out_t, out_p = c_labels[j]
                choices.append({
                    "id": f"c{j+1}",
                    "label": lbl,
                    "tradeoff": trd,
                    "deltas": delta_sets[j],
                    "zone": zones_seq[min(4, step + 1)],
                    "action": "talk_table" if is_love else ("work_laptop" if j == 1 else "look_horizon"),
                    "mood": "storm" if j == 2 and is_love else ("dawn" if j == 1 else "day"),
                    "actorMode": c_actors[j],
                    "prop": c_props[j],
                    "next": nxt,
                    "outcomes": [
                        {"id": f"o{j+1}a", "title": out_t, "text": out_p, "baseWeight": 62, "band": "high", "deltas": delta_sets[j], "next": nxt},
                        {"id": f"o{j+1}b", "title": out_t, "text": out_p, "baseWeight": 38, "band": "moderate", "deltas": {k0: -4, k4: -3, k2: 5}, "next": nxt},
                    ],
                })
            events[eid] = {
                "id": eid, "chapter": chapters[step][lang], "title": titles[step],
                "narrative": narrs[step], "prompt": prompts[step],
                "scene": {"caption": titles[step]},
                "zone": z, "action": "talk_table" if is_love else "look_horizon",
                "mood": m, "actorMode": actor, "prop": prop,
                "anim": spec["anim"], "choices": choices,
                "why": {"text": why_t, "evidence": ev_ref},
                "tags": [spec["cat"], spec["id"]],
            }
    return events

def build_endings(spec, lang, inds):
    k0, k1, _, _, k4 = [x["id"] for x in inds]
    if lang == "zh":
        rows = [
            ("strong", {k1: 58}, "稳健破局，看清真正筹码", "你在高压权衡中守住了核心底线，换来更清晰的长期主动权。", "你已验证这条路径具备现实支撑，只要维持当前边界就能持续复利。", "别因阶段顺利而忽视隐性精力透支或关系里的细微失衡。"),
            ("strain", {k4: 44}, "目标推进，但身心已亮黄灯", "你拿到了看得见的进展，但持续内耗与情感/精力赤字正在反噬生活质量。", "方向本身可行，但当前节奏不可持续，必须立刻重建恢复机制。", "最大的隐患不是能力不足，而是把短期冲刺当成长期常态。"),
            ("balanced", {}, "清醒复盘，进退皆有余地", "这一轮推演没有童话结局，但让你在真正下注前彻底看清了关键前提与底线。", "这条路适合在你核实核心资金与人际共识后再稳步加码。", "最值得警惕的是模糊预期与未提前谈清的隐性成本。"),
        ]
        tks = ["用两周做一次低成本现实核验，验证最关键的一条假设。", "与最直接受影响的人坦诚对齐金钱边界与时间预期。", "定下明确的复盘日期，以真实反馈而非情绪决定下一步。"]
    elif lang == "vi":
        rows = [
            ("strong", {k1: 58}, "Vững vàng bứt phá với ranh giới rõ ràng", "Bạn giữ được nền tảng cốt lõi qua những va chạm thực tế và giành lại quyền chủ động dài hạn.", "Hướng đi này thực sự khả thi khi bạn duy trì kỷ luật tài chính và sự minh bạch như vừa rồi.", "Đừng chủ quan trước những vết nứt nhỏ về cảm xúc hoặc sự mệt mỏi tích tụ."),
            ("strain", {k4: 44}, "Có tiến triển nhưng sức bền đã báo động", "Bạn đạt được kết quả trước mắt, nhưng áp lực kéo dài đang bào mòn tinh thần và sự gắn kết.", "Mục tiêu là đúng nhưng tốc độ hiện tại khó duy trì lâu dài nếu không giảm tải.", "Rủi ro lớn nhất nằm ở việc đánh đổi sức khỏe và sự bình yên lấy tốc độ ngắn hạn."),
            ("balanced", {}, "Tỉnh táo nhìn rõ đánh đổi, vẫn còn quyền chọn", "Lượt mô phỏng không tô hồng kết quả, nhưng giúp bạn nhìn thấu điều kiện thật trước khi cam kết.", "Hướng đi này phù hợp nhất khi bạn kiểm chứng xong quỹ dự phòng và sự đồng thuận của người liên quan.", "Hãy đặc biệt cảnh giác với những kỳ vọng ngầm chưa từng nói thẳng với nhau."),
        ]
        tks = ["Dành hai tuần kiểm chứng giả định rủi ro nhất bằng dữ liệu hoặc trải nghiệm thật.", "Ngồi lại trao đổi thẳng thắn với người liên quan về giới hạn tiền bạc và thời gian.", "Đặt mốc ngày cụ thể để đánh giá lại bằng chứng thực tế trước khi bước tiếp."]
    else:
        rows = [
            ("strong", {k1: 58}, "Grounded momentum with clear boundaries", "You navigated real pushback without losing your core floor, earning durable long-term leverage.", "This path holds up when you keep financial buffers explicit and expectations transparent.", "Watch out for quiet burnout or unspoken drift even when headline progress looks strong."),
            ("strain", {k4: 44}, "Visible traction, but wellbeing is flashing amber", "You forced real movement, yet sustained stress and hidden costs are eroding daily peace.", "The direction can work, but the pace you carried is unsustainable without an immediate reset.", "The biggest risk exposed here is treating a high-stress sprint as a permanent lifestyle."),
            ("balanced", {}, "Clear-eyed trade-offs with options still open", "This run delivered no fairy tale, yet it exposed the exact constraints you need to verify before committing.", "This path works best once your cash buffer and key personal alignments are confirmed in writing.", "Watch closely for unspoken assumptions and hidden friction with people closest to you."),
        ]
        tks = ["Spend two weeks testing your riskiest assumption against real-world evidence.", "Have one candid conversation aligning money boundaries and timelines with key people involved.", "Set a fixed calendar date to review concrete proof before making an irreversible move."]

    out = []
    for eid, cond, title, summ, fit, watch in rows:
        if_obj = {"min": cond} if eid == "strong" else ({"max": cond} if eid == "strain" else {})
        out.append({
            "id": eid, "title": title, "summary": summ, "uncertain": [watch],
            "if": if_obj, "anim": ["horizon", {"time": "dawn"}],
            "conclusion": {"headline": title + ": " + summ, "fitWhen": fit, "watchOut": watch, "takeaways": tks},
        })
    return out

def main():
    # 1. Fetch real Zhihu posts for all 17 new scenarios once
    zh_cache = {}
    for spec in NEW_CASES:
        posts = zhihu_search(spec["query"])
        zh_cache[spec["id"]] = posts
        print(f"zhihu {spec['id']}: {len(posts)} real posts")

    # 2. Write all 17 new scenarios + catalog.json for en, zh, vi
    CAT_LABELS = {
        "career": {"en": "Career", "zh": "职业", "vi": "Sự nghiệp"},
        "love": {"en": "Love & Relationships", "zh": "感情与亲密关系", "vi": "Tình yêu & Quan hệ"},
        "study": {"en": "Study & Exams", "zh": "升学与考证", "vi": "Học tập & Thi cử"},
        "money": {"en": "Money & Living", "zh": "财务与安居", "vi": "Tài chính & Đời sống"},
        "startup": {"en": "Venture", "zh": "创业", "vi": "Khởi nghiệp"},
        "life": {"en": "Life & Family", "zh": "人生与家庭", "vi": "Cuộc sống & Gia đình"},
    }

    for lang in ("en", "zh", "vi"):
        catalog = []
        # Include existing 3 flagships first
        for fid, fcat, forder in [("career", "career", 1), ("startup", "startup", 2), ("masters", "study", 3)]:
            fp = DATA / lang / f"{fid}.json"
            fk = json.loads(fp.read_text(encoding="utf-8"))
            fk["cat"] = fcat
            # Fix startup cover to warm dawn (no dark-navy outlier)
            if fid == "startup":
                fk["anim"] = ["ledger", {"time": "dawn", "obj": "runway_ledger"}]
            fp.write_text(json.dumps(fk, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
            catalog.append({
                "id": fid, "cat": fcat, "category": CAT_LABELS[fcat][lang], "order": forder,
                "title": fk["title"], "blurb": fk["blurb"], "minutes": fk["minutes"],
                "nodes": len(fk.get("events", {})), "anim": fk.get("anim", ["viaduct", {}]),
                "duo": False,
            })

        for spec in NEW_CASES:
            inds = build_indicators(lang, spec["duo"])
            posts = zh_cache.get(spec["id"]) or []
            evidence = []
            for idx, p in enumerate(posts):
                claim = p["source_title"] if lang == "zh" else f"Zhihu account: {p['source_title']}"
                lim = {"zh": "单个作者经历，需结合自身城市与经济条件核实。", "vi": "Trải nghiệm cá nhân trên Zhihu, cần đối chiếu với bối cảnh của bạn.", "en": "Single Zhihu writer's account; verify against your own city and budget."}[lang]
                ctx = {"zh": "面临同类现实权衡的知乎亲历者", "vi": "Người chia sẻ trải nghiệm thực tế trên Zhihu", "en": "First-hand Zhihu account on this dilemma"}[lang]
                evidence.append({
                    "id": f"e{idx+1}", "provenance": "zhihu_official_api",
                    "insight_type": ["experience", "risk", "contradiction", "challenge"][idx % 4],
                    "claim": claim, "detail": f"{claim} ({ctx}. {lim})",
                    "context": ctx, "limitations": lim,
                    "source_title": p["source_title"], "excerpt": p["excerpt"],
                    "source_url": p["source_url"], "author_name": p["author_name"],
                    "tags": [spec["cat"], spec["id"]],
                })
            ev_ids = [e["id"] for e in evidence]
            paths = []
            for p_id, p_zone, p_actor, p_prop, p_title, p_sum in spec["paths"]:
                paths.append({
                    "id": p_id, "title": p_title[lang], "summary": p_sum[lang],
                    "prologue": p_sum[lang] + " " + spec["blurb"][lang],
                    "best": [p_sum[lang]], "costs": [{"en": "Real trade-offs in time, money, or emotions.", "zh": "伴随真实的时间、资金或情绪代价。", "vi": "Đi kèm đánh đổi thực tế về thời gian, tài chính hoặc cảm xúc."}[lang]],
                    "assumptions": [{"en": "Key people and constraints hold steady.", "zh": "核心前提与外部约束保持在可承受范围内。", "vi": "Các ràng buộc cốt lõi nằm trong ngưỡng chịu đựng."}[lang]],
                    "start_event": f"{p_id.lower()}1", "zone": p_zone, "mood": spec["mood"],
                    "actorMode": p_actor, "prop": p_prop, "anim": spec["anim"], "start": {},
                })
            case_obj = {
                "id": spec["id"], "cat": spec["cat"], "order": spec["order"],
                "category": CAT_LABELS[spec["cat"]][lang], "minutes": 5, "version": "2.0",
                "probModelVersion": "2.0-illustrative", "duo": spec["duo"],
                "title": spec["title"][lang], "question": spec["title"][lang],
                "blurb": spec["blurb"][lang], "anim": spec["anim"],
                "queries": [spec["query"]], "indicators": inds,
                "profile": build_profile(lang, spec["duo"]),
                "paths": paths, "events": build_events_for_case(spec, lang, inds, ev_ids),
                "endings": build_endings(spec, lang, inds), "evidence": evidence, "stress": [],
            }
            (DATA / lang / f"{spec['id']}.json").write_text(json.dumps(case_obj, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
            catalog.append({
                "id": spec["id"], "cat": spec["cat"], "category": CAT_LABELS[spec["cat"]][lang], "order": spec["order"],
                "title": case_obj["title"], "blurb": case_obj["blurb"], "minutes": case_obj["minutes"],
                "nodes": len(case_obj["events"]), "anim": case_obj["anim"], "duo": spec["duo"],
            })

        (DATA / lang / "catalog.json").write_text(json.dumps(catalog, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
        print(f"wrote {lang}/catalog.json ({len(catalog)} scenarios)")

if __name__ == "__main__":
    main()
