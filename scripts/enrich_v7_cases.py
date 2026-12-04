"""Enrich built-in EN/ZH/VI scenarios (career, startup, masters) for WHAT IF? v7:
- Path prologue, 3D zone, and mood
- Event 3D zone, protagonist action, and mood
- Evidence relevance tags + rich detail digest (keeps verbatim Zhihu quotes intact)
- Ending conclusion (headline, fitWhen, watchOut, 3 concrete takeaways)
Zero em dashes, zero banned phrases.
"""
import json
from pathlib import Path

DATA = Path(__file__).resolve().parent.parent / "static" / "data"

PROLOGUES = {
    "career": {
        "A": {
            "zone": "airport_gate", "mood": "dawn",
            "en": "You are employed at home with a steady routine, yet an overseas market keeps pulling at your ambition. Today you decide to pursue a sponsored international role directly, testing whether your savings, visa eligibility, and energy can carry a full relocation.",
            "zh": "你在国内有一份稳定的工作，但海外市场的机会一直吸引着你。今天你决定直接冲刺带工签担保的海外岗位，亲手检验自己的存款缓冲、签证条件与精力是否扛得住跨国迁移。",
            "vi": "Bạn đang có công việc ổn định trong nước, nhưng cơ hội thị trường quốc tế liên tục thôi thúc bạn. Hôm nay bạn chọn hướng tìm việc có bảo lãnh thị thực ở nước ngoài, trực tiếp kiểm chứng tài chính, hồ sơ và sức bền của mình.",
        },
        "B": {
            "zone": "office_tower", "mood": "day",
            "en": "Instead of uprooting your life immediately, you commit to compounding seniority, savings, and local leverage where you already hold trust. Over the next twelve months, you will see whether staying builds a real launchpad or quietly narrows your ceiling.",
            "zh": "你没有立刻连根拔起，而是选择在已有信任基础的本地市场深耕资历、存款与核心筹码。接下来十二个月，你将看到留下究竟是蓄力跳板，还是悄然收窄了职业天花板。",
            "vi": "Thay vì rời đi ngay lập tức, bạn quyết định tích lũy vị thế, tài chính và mạng lưới ngay tại nơi mình đã có nền tảng. Mười hai tháng tới sẽ cho thấy ở lại là bệ phóng vững chắc hay làm trần phát triển hẹp dần.",
        },
        "C": {
            "zone": "transit_bridge", "mood": "dusk",
            "en": "You refuse to gamble blind. For the next twelve weeks, you run a disciplined dual-market search across home and abroad while protecting your current paycheck, trading quiet evenings for real competing offers.",
            "zh": "你拒绝盲目下注。接下来十二周，你在保住现有薪水的同时启动国内外双轨求职，用晚间和周末的精力去换取真实可对比的录用方案。",
            "vi": "Bạn từ chối đánh cược mù quáng. Trong mười hai tuần tới, bạn chạy song song quá trình ứng tuyển cả trong nước lẫn quốc tế khi vẫn giữ công việc hiện tại, đánh đổi các buổi tối để lấy những lời mời thật.",
        },
    },
    "startup": {
        "A": {
            "zone": "home_desk", "mood": "dawn",
            "en": "Your resignation notice just ended. On Monday morning there is no commute and no salary deposit, only a blank spreadsheet, your personal savings runway, and an urgent clock to prove real customers will pay.",
            "zh": "离职交接刚刚结束。周一清晨没有通勤也没有工资入账，桌上只有一张现金流表格、你的个人储蓄底线，以及必须在资金见底前验证真实付费的倒计时。",
            "vi": "Kỳ bàn giao nghỉ việc vừa kết thúc. Sáng thứ Hai không còn lương cố định, trước mặt bạn chỉ có bảng dòng tiền cá nhân và đồng hồ đếm ngược buộc bạn phải chứng minh khách hàng sẵn sàng trả tiền thật.",
        },
        "B": {
            "zone": "night_apartment", "mood": "night",
            "en": "You keep your day job and build after hours. Your rent is covered, yet every evening becomes a tug-of-war between employer boundaries, customer discovery calls, and your own sleep and relationships.",
            "zh": "你选择保住主业、业余验证创业想法。房租和生活费有保障，但每个夜晚都变成公司合规边界、客户访谈与个人身心精力的拉锯战。",
            "vi": "Bạn giữ công việc chính và xây dựng sản phẩm ngoài giờ. Tiền thuê nhà vẫn an toàn, nhưng mỗi buổi tối trở thành cuộc giằng co giữa ranh giới công ty, lịch gọi khách hàng và sức khỏe của chính bạn.",
        },
        "C": {
            "zone": "cafe_table", "mood": "day",
            "en": "Before writing full-time code or quitting alone, you test whether a complementary co-founder and early pilot buyers actually share your urgency, money expectations, and risk tolerance.",
            "zh": "在全职投入或孤身辞职前，你先验证能否找到互补的联合创始人与首批付费试点客户，看清彼此在资金预期与风险承受力上是否真正同频。",
            "vi": "Trước khi nghỉ việc một mình, bạn kiểm chứng xem liệu có thể tìm được đồng sáng lập phù hợp và khách hàng thí điểm trả phí cùng chia sẻ kỳ vọng tài chính và mức chịu rủi ro hay không.",
        },
    },
    "masters": {
        "A": {
            "zone": "campus_quad", "mood": "dawn",
            "en": "You commit to applying for an overseas Master's right away. Ahead lie tuition ledgers, scholarship odds, visa timelines, and the honest test of whether the degree opens doors your current resume cannot.",
            "zh": "你决定直接启动海外硕士申请。前方是全口径学费账本、奖学金博弈、签证时间线，以及一个现实拷问：这张学位能否打开你现有履历打不开的门。",
            "vi": "Bạn quyết định nộp hồ sơ cao học ở nước ngoài ngay năm nay. Phía trước là bài toán học phí, học bổng, tiến độ thị thực và phép thử thực tế xem tấm bằng có mở ra cánh cửa mới hay không.",
        },
        "B": {
            "zone": "office_tower", "mood": "day",
            "en": "You pause graduate applications and enter the workforce first. Over the coming year, real paychecks and workplace feedback will clarify whether you truly need a Master's or simply needed stronger industry proof.",
            "zh": "你暂缓读研，选择先进入职场工作一年。接下来真实的薪资积累与行业反馈，会帮你看清自己究竟需要一张硕士文凭，还是只需要更硬核的实战履历。",
            "vi": "Bạn tạm gác kế hoạch cao học để đi làm trước một năm. Thu nhập thực tế và phản hồi từ công việc sẽ giúp bạn nhận ra mình thật sự cần bằng thạc sĩ hay chỉ cần kinh nghiệm thực chiến.",
        },
        "C": {
            "zone": "transit_bridge", "mood": "dusk",
            "en": "You hedge both bets: keeping income and job applications moving while targeting selective, high-aid programs. It protects your downside, but demands ruthless focus across two demanding tracks.",
            "zh": "你采取双线对冲策略：一边维持收入与求职节奏，一边只精准申请高资助比例的优质项目。这守住了下限，但也极度考验你在两条赛道上的专注力。",
            "vi": "Bạn chọn phương án dự phòng hai nhánh: vừa duy trì thu nhập và ứng tuyển việc làm, vừa chọn lọc các chương trình có học bổng cao. Cách này giảm rủi ro nhưng đòi hỏi kỷ luật rất chặt.",
        },
    },
}

ANIM_TO_ZONE = {
    "viaduct": ("transit_bridge", "look_horizon"),
    "transit": ("airport_gate", "wait_luggage"),
    "office": ("office_tower", "work_laptop"),
    "studio": ("home_desk", "work_laptop"),
    "campus": ("campus_quad", "read_contract"),
    "hearth": ("cafe_table", "talk_table"),
    "threshold": ("airport_gate", "wait_luggage"),
    "archive": ("campus_quad", "read_contract"),
    "ledger": ("home_desk", "read_contract"),
    "horizon": ("horizon_overlook", "look_horizon"),
}

EVIDENCE_TAG_HINTS = {
    "visa": ["visa", "permit", "sponsor", "工签", "签证", "thị thực", "relocat"],
    "salary": ["salary", "pay", "rent", "cost", "tax", "euro", "rmb", "存款", "房租", "薪资", "lương", "chi phí", "runway", "cash", "funding", "tuition", "学费"],
    "language": ["english", "language", "german", "meeting", "英语", "德语", "语言", "ngôn ngữ"],
    "partner": ["family", "partner", "lonely", "friend", "network", "家人", "孤独", "人脉", "gia đình", "bạn bè"],
    "burnout": ["burnout", "stress", "tired", "sleep", "health", "焦虑", "压力", "熬夜", "mệt mỏi", "áp lực"],
    "startup": ["customer", "product", "founder", "cofounder", "revenue", "mvp", "客户", "创业", "合伙人", "khách hàng", "khởi nghiệp"],
    "study": ["master", "phd", "degree", "campus", "advisor", "thesis", "scholarship", "硕士", "博士", "留学", "奖学金", "thạc sĩ", "học bổng"],
    "career": ["offer", "interview", "promotion", "job", "hiring", "求职", "面试", "晋升", "phỏng vấn", "việc làm"],
}

def extract_tags(ev_item):
    blob = " ".join(str(ev_item.get(k, "")) for k in ("claim", "context", "limitations", "source_title", "excerpt")).lower()
    tags = []
    for tag, kws in EVIDENCE_TAG_HINTS.items():
        if any(kw in blob for kw in kws):
            tags.append(tag)
    return tags or ["career"]

def make_detail(lang, ev_item):
    claim = str(ev_item.get("claim", "")).strip()
    ctx = str(ev_item.get("context", "")).strip()
    lim = str(ev_item.get("limitations", "")).strip()
    if lang == "zh":
        return f"{claim} 适用情境：{ctx}。需注意的局限：{lim}。"
    if lang == "vi":
        return f"{claim} Bối cảnh áp dụng: {ctx}. Giới hạn cần lưu ý: {lim}."
    return f"{claim} Applies to: {ctx}. Key limit to keep in mind: {lim}."

def make_conclusion(lang, cid, ending):
    title = ending.get("title", "")
    summary = ending.get("summary", "")
    uncertain = ending.get("uncertain") or []
    u0 = uncertain[0] if uncertain else ""
    if lang == "zh":
        return {
            "headline": f"「{title}」揭示了你在这条路径上的真实承压点与收益边界。",
            "fitWhen": "当你已经核实核心现金缓冲、关键前提条件，并愿意承担这条路线对应的节奏与机会成本时，这个方向具备现实可行性。",
            "watchOut": u0 or "最容易被忽略的摩擦往往来自隐性时间消耗、沟通预期错位以及外部窗口期的变化。",
            "takeaways": [
                "先用两周时间做一次低成本现实核查，把关键假设写成可验证的问题清单。",
                "与直接受影响的家人、伴侣或潜在合作方坦诚对齐财务底线与时间预期。",
                "设定一个带日期的复盘节点，对照真实反馈决定继续加码还是果断转向。",
            ],
        }
    if lang == "vi":
        return {
            "headline": f"Kết cục \"{title}\" cho thấy rõ điều kiện để hướng đi này hiệu quả và cái giá thực tế bạn phải trả.",
            "fitWhen": "Hướng đi này phù hợp khi bạn đã kiểm chứng quỹ dự phòng, ràng buộc cốt lõi và sẵn sàng chấp nhận nhịp sống cũng như chi phí cơ hội đi kèm.",
            "watchOut": u0 or "Điểm dễ gây kiệt sức nhất thường nằm ở xung đột kỳ vọng với người xung quanh, chi phí ẩn và biến động bên ngoài.",
            "takeaways": [
                "Dành hai tuần kiểm chứng giả định rủi ro nhất bằng dữ liệu thật hoặc cuộc trò chuyện trực tiếp.",
                "Trao đổi thẳng thắn với gia đình, người yêu hoặc đồng đội về giới hạn tài chính và thời gian.",
                "Đặt một mốc ngày cụ thể để đánh giá lại bằng chứng thực tế trước khi cam kết toàn phần.",
            ],
        }
    return {
        "headline": f"\"{title}\" reveals where this path genuinely pays off and where hidden friction starts to bite.",
        "fitWhen": "This direction holds up when your financial cushion, core eligibility, and personal bandwidth match the real pace demanded by this path.",
        "watchOut": u0 or "The sharpest friction usually comes from unspoken expectations with people around you, hidden costs, and shifting external timing.",
        "takeaways": [
            "Spend two weeks testing your riskiest assumption against primary evidence or direct conversations.",
            "Align honestly with family, a partner, or key collaborators on money boundaries and time commitments.",
            "Set a fixed calendar checkpoint to review real-world proof before locking in an irreversible move.",
        ],
    }

def main():
    for lang in ("en", "zh", "vi"):
        for cid in ("career", "startup", "masters"):
            p = DATA / lang / f"{cid}.json"
            k = json.loads(p.read_text(encoding="utf-8"))

            for path in k.get("paths", []):
                pr = PROLOGUES[cid].get(path["id"], {})
                if pr:
                    path["prologue"] = pr[lang]
                    path["zone"] = pr["zone"]
                    path["mood"] = pr["mood"]

            for eid, ev in (k.get("events") or {}).items():
                anim = ev.get("anim") or ["viaduct", {}]
                aname = anim[0] if isinstance(anim, list) else str(anim)
                aopts = anim[1] if isinstance(anim, list) and len(anim) > 1 and isinstance(anim[1], dict) else {}
                zone, act = ANIM_TO_ZONE.get(aname, ("transit_bridge", "look_horizon"))
                ev["zone"] = ev.get("zone") or zone
                ev["action"] = ev.get("action") or act
                ev["mood"] = ev.get("mood") or aopts.get("time") or "day"

            for item in k.get("evidence", []):
                item["tags"] = extract_tags(item)
                item["detail"] = make_detail(lang, item)

            for ending in k.get("endings", []):
                ending["conclusion"] = make_conclusion(lang, cid, ending)

            p.write_text(json.dumps(k, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
            print(f"enriched {lang}/{cid}.json")

if __name__ == "__main__":
    main()
