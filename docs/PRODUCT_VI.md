# Mô tả sản phẩm: Zhihu What If?

## 1. Vấn đề
Những quyết định lớn (ở lại hay đi, đi làm hay khởi nghiệp, học tiếp hay đi làm) thường dựa trên lời khuyên rời rạc, và không có cách nào "trải nghiệm" hậu quả trước khi chọn. Tìm kiếm cho ý kiến, chatbot cho một câu trả lời tự tin. Không cái nào cho phép đi thử "nếu chọn thế này thì sao".

## 2. Giải pháp
Một mô phỏng có hướng dẫn. Người dùng mô tả quyết định và trả lời vài câu hỏi bối cảnh. Hệ thống thu thập bằng chứng, dựng ba con đường thực sự khác nhau, rồi để người dùng sống qua bốn sự kiện trên mỗi con đường, đưa ra lựa chọn ở từng bước. Cuối cùng so sánh các con đường và đưa ra "Bản kế hoạch quyết định cá nhân": rủi ro chính, giả định then chốt, khoảng trống thông tin, thí nghiệm nhỏ, và kế hoạch 7/30/90 ngày.

Sản phẩm khám phá hệ quả. Không dự đoán tương lai và không đưa ra con số kiểu "thành công 73%".

## 3. Cách hoạt động
Năm tác tử theo vai trò sau một bộ điều phối: Phân tích quyết định, Nghiên cứu tri thức, Kiến trúc kịch bản (được Người đánh giá phản biện kiểm tra), Động cơ mô phỏng, Chiến lược gia quyết định. Đầu ra được kiểm tra theo schema. Các rào chắn nằm trong mã: mã bằng chứng không tồn tại bị loại; khẳng định không có nguồn hợp lệ bị hạ thành "giả định"; mọi mục có nhãn nguồn gốc; nội dung pháp lý và nhập cư nhắc "hãy kiểm tra nguồn chính thức".

## 4. Vai trò của tri thức Zhihu
Lớp bằng chứng là một nhà cung cấp có thể thay thế. Các quan điểm (tích cực, tiêu cực, trung lập) và trải nghiệm thật làm cho các con đường cụ thể. Bản mẫu này dùng **bộ dữ liệu demo có gán nhãn rõ** vì điều khoản dữ liệu chính thức của Zhihu chưa được xác nhận; không có việc thu thập dữ liệu trái phép. Nguồn Zhihu được cấp quyền có thể cắm vào cùng giao diện.

## 5. Điểm khác biệt
- Tương tác, không phải báo cáo: lựa chọn của người dùng thay đổi câu chuyện.
- Ba con đường được kiểm tra độ khác biệt trước khi hiển thị.
- Mọi khẳng định đều truy vết được (có bằng chứng / giả định).
- Hỗ trợ tiếng Anh, tiếng Trung, tiếng Việt, hướng tới du học sinh và người sống ở nước ngoài.

## 6. Hiện trạng
Ứng dụng web chạy được: luồng 6 bước, 3 ngôn ngữ, 14 bài kiểm thử tự động, chạy end-to-end trên trình duyệt với LLM thật ở cả ba ngôn ngữ, tệp triển khai Docker, phiên demo ghi sẵn để dự phòng.

## 7. Giới hạn và bước tiếp theo
Bằng chứng demo chỉ phủ ba chủ đề. Tiếp theo: truy xuất Zhihu được cấp quyền, thêm chủ đề, tài khoản và lưu phiên, đánh giá chất lượng con đường cùng người dùng thật.
