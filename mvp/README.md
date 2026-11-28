# HCMUT E-Mobility Hub MVP

Ứng dụng mô phỏng hệ thống trạm xe điện thông minh trong khuôn viên ĐHBK TP.HCM (Cơ sở 1 Quận 10 & Cơ sở 2 Dĩ An) cho 3 vai trò: **Student**, **Field Staff**, và **Operator**.

## 1. Cách chạy nhanh (Quick Start)

### Cách 1: Mở trực tiếp không cần cài đặt
Mở trực tiếp file `dist/index.html` bằng trình duyệt (Chrome, Edge, Firefox, Safari).

### Cách 2: Chạy qua Python Local Server
```bash
python server.py
```
Tự động mở tại `http://localhost:8080`.

### Cách 3: Build & Chạy bộ Test tự động bằng Node.js
```bash
# Đóng gói lại src/ ra dist/app.bundle.js và dist/styles.css
npm run build

# Chạy toàn bộ 24 bộ test tự động (TC-01 -> TC-24)
npm test

# Mở local web server tại http://localhost:8080
npm start
```

## 2. Tài khoản Demo có sẵn

| Vai trò | Họ tên | Mã số (ID) | Cơ sở mặc định | Ví ban đầu |
| :--- | :--- | :--- | :--- | :--- |
| **Student** | Nguyễn Văn A | `2348192` | Cơ sở 1 (Quận 10) | `285,000 VND` |
| **Student** | Trần Thị B | `2461905` | Cơ sở 2 (Dĩ An) | `320,000 VND` |
| **Field Staff** | Lê Hoàng C | `2275041` | Cơ sở 1 & 2 | `150,000 VND` |
| **Operator** | Võ Minh D | `2190438` | Toàn hệ thống | `500,000 VND` |

## 3. Giải thích chi tiết các trường hợp What-If Simulation (`SCR-13`)

Chức năng **What-If Demand Simulation** nằm tại màn hình **Operator → Hub Overview (`SCR-13`)**, giúp người vận hành dự báo thiếu xe trước giờ cao điểm mà không làm ảnh hưởng dữ liệu thật đang chạy.

### Cách thuật toán hoạt động
1. Hệ thống tạo một **bản sao độc lập (isolated snapshot)** của 4 Hub tại thời điểm bấm nút.
2. Tính nhu cầu dự kiến trong 30 phút tới tại Hub mục tiêu: `ProjectedDemand30Min = ceil(expectedDemand30Min × hệ_số_surge)`.
3. Tìm Hub nguồn đang dư nhiều E-Bike nhất nhưng vẫn đảm bảo giữ lại mức tồn tối thiểu (`minSourceStock = max(expectedDemand30Min, ceil(20% × sức_chứa))`).
4. Tính số xe đề xuất chuyển (`1–6` xe) dựa trên độ thiếu hụt dự báo, lượng xe dư tại Hub nguồn và số dock trống thực tế tại Hub đích (`targetFreeDocks`).

### 5 trường hợp (Cases) của What-If Simulation
1. **Case 1 — Chạy thử chỉ đọc (Isolated Read-Only Preview):**
   - Chọn **Target Hub** (ví dụ `Khu Giảng Đường B4-B6`, đang chỉ có `2` E-Bikes) và **Demand Scenario** (`1.0x`, `1.35x`, `1.6x`, `2.0x`), bấm **Run Simulation**.
   - Sinh ra bản ghi `SIM-7001` ở trạng thái `Ready to Apply`. Mọi con số xe thực tế trên 4 thẻ Hub bên dưới **giữ nguyên 100%** (được kiểm chứng tự động ở `TC-22`).
2. **Case 2 — Áp dụng đề xuất hợp lệ (`<= 30 phút` và độ lệch đội xe `<= 10%`):**
   - Bấm **Create Transfer** ngay sau khi chạy mô phỏng.
   - Hệ thống kiểm tra tuổi snapshot `<= 30 phút` và tổng xe toàn mạng chưa lệch quá `10%`, sau đó tự động tạo lệnh điều phối thật (`RDS-4003`, trạng thái `Assigned`) chuyển sang hàng đợi của **Field Staff** (`SCR-09` / `SCR-10`).
3. **Case 3 — Snapshot quá hạn 30 phút (`> 30m Expired`):**
   - Nếu để quá 30 phút mới áp dụng, dữ liệu dự báo không còn đáng tin cậy.
   - Trên giao diện `SCR-13`, bấm nút **Test >30m Expired** cạnh nút `Create Transfer`: hệ thống sẽ mô phỏng mốc thời gian `+35 phút` và chặn lại với thông báo `Simulation snapshot expired: Age (...) exceeds 30-minute limit.`
4. **Case 4 — Đội xe thực tế biến động mạnh (`> 10% Fleet Drift`):**
   - Nếu sau khi chụp snapshot, tổng số xe đang đỗ tại các Hub thay đổi vượt quá **10%** so với lúc chạy mô phỏng (`|currentTotal - baselineTotal| / baselineTotal > 0.10`), hệ thống từ chối áp dụng và báo `Simulation snapshot stale: Fleet count drifted by ... (> 10% limit).`
5. **Case 5 — Chặn bởi giới hạn vận hành thực tế khi tạo lệnh:**
   - Khi bấm **Create Transfer**, lệnh đi qua bộ kiểm tra điều phối thực tế: nhân viên hiện trường chỉ được giữ tối đa **3 lệnh đang mở** (mặc định Lê Hoàng C đã có 2 lệnh mẫu `RDS-4001`, `RDS-4002`; tạo thêm lệnh thứ 3 sẽ thành công, nhưng nếu tạo tiếp lệnh thứ 4 khi chưa hoàn thành/hủy bớt lệnh cũ thì hệ thống sẽ chặn và báo `Field Staff workload limit reached`).

## 4. Hướng dẫn Test toàn bộ 24 Testcase tự động (`npm test`)

Chạy lệnh sau tại thư mục gốc dự án:
```bash
npm test
```
Kỳ vọng đầu ra cuối cùng: `ALL 24/24 TEST SUITES PASSED SUCCESSFULLY!`

| Mã TC | Nội dung kiểm tra chính | Kết quả kỳ vọng |
| :--- | :--- | :--- |
| **TC-01** | Đăng nhập Student Cơ sở 1 & 2, đổi tài khoản, nạp ví BKPay (chặn `< 10,000 VND`) | `PASS` |
| **TC-02** | Đặt chỗ đỗ xe, chặn đặt trùng biển số cùng khung giờ, `CONFIRMED -> ACTIVE -> COMPLETED`, chặn hủy sau khi vào bãi | `PASS` |
| **TC-03** | Gửi yêu cầu sạc EV thông minh, tính độ trễ cho phép (slack/laxity), bắt đầu và hoàn tất sạc | `PASS` |
| **TC-04** | Thuê xe dùng chung (`IN_USE`), chặn thuê trùng xe đang bận, trả xe về dock và tính cước thực tế | `PASS` |
| **TC-05** | Tạo lệnh điều phối xe giữa 2 Hub và chạy đủ quy trình `ASSIGNED -> IN_TRANSIT -> COMPLETED` | `PASS` |
| **TC-06** | Operator xác nhận cảnh báo (`acknowledgeAlert`) và cập nhật bảng giá dịch vụ | `PASS` |
| **TC-07** | Kiểm tra cú pháp và khả năng biên dịch của file `dist/app.bundle.js` qua `node:vm` | `PASS` |
| **TC-08** | Đồng bộ giá thuê mới xuống toàn bộ xe dùng chung và từ chối mức giá âm (`<= 0`) | `PASS` |
| **TC-09** | Ưu tiên trạng thái quá tải bãi đỗ (`CONGESTED` khi `>= 90%`) cao hơn thiếu xe (`LOW_FLEET` `<= 20%`) | `PASS` |
| **TC-10** | Giữ lại `15%` slot làm đệm trả xe (`returnBufferSlots`) và sinh chuỗi giải thích thứ tự ưu tiên sạc | `PASS` |
| **TC-11** | Khởi chạy bundle, kiểm tra màn hình đăng nhập, form đăng ký SV, form báo lỗi SV và render toàn bộ `SCR-01..SCR-18` | `PASS` |
| **TC-12** | Sai mật khẩu 5 lần liên tiếp khóa tài khoản 15 phút; mở khóa lại sau 16 phút | `PASS` |
| **TC-13** | 3 vùng trạng thái độc lập của xe dùng chung và biên mức pin `29%` (khóa + tự sạc), `30%`, `31%` | `PASS` |
| **TC-14** | Báo lỗi kỹ thuật khóa thiết bị ngay (`SUSPENDED`) và chỉ mở lại khi kết quả sửa là `PASS` + cảm biến ổn định | `PASS` |
| **TC-15** | Giới hạn mỗi SV giữ tối đa 1 xe, tự hủy giữ chỗ sau 15 phút (idempotent) và kiểm tra khóa tài nguyên (`LockManager`) | `PASS` |
| **TC-16** | Đặt chỗ kèm sạc EV, rollback nguyên tử khi hết trụ sạc, xử lý lệch cảm biến `> 2 phút` (`NEEDS_CHECK` + đổi ô) và chặn khi chạm `15%` buffer | `PASS` |
| **TC-17** | Ràng buộc tạo lệnh điều phối: tuyến đóng, thời gian đi `> 20 phút`, tồn kho tối thiểu Hub nguồn, thiếu dock Hub đích, quá 3 lệnh/nhân viên | `PASS` |
| **TC-18** | Các nhánh ngoại lệ của điều phối: giao một phần (`PARTIALLY_COMPLETED`), thất bại (`FAILED`), hủy (`CANCELLED`), quá 30 phút chưa nhận (`EXPIRED`) | `PASS` |
| **TC-19** | Sắp xếp sạc theo dải pin `5%` (`20%` & `24%` đứng trước `28%`), ưu tiên xe sắp đi `<= 30 phút` trong cùng dải | `PASS` |
| **TC-20** | Xử lý lỗi trụ sạc: dừng an toàn, ghi nhận kWh đã nạp, khóa trụ hỏng và chuyển phiên sang trụ rảnh cùng Hub | `PASS` |
| **TC-21** | Giới hạn công suất lưới Hub, cắt sạc ở `80%` lúc cao điểm, bóp dòng tối thiểu `3.3 kW`, tạm dừng (`PAUSED`) và sạc tiếp (`CHARGING`) | `PASS` |
| **TC-22** | Cô lập dữ liệu What-If Simulation (không đổi dữ liệu thật), chặn snapshot `> 30 phút`, cho phép áp dụng khi `<= 30 phút` & lệch `<= 10%` | `PASS` |
| **TC-23** | Kiểm tra bảng dữ liệu cuộn ngang `.table-wrapper`, khung điện thoại `.ios-body-inner` và safe-area viewport | `PASS` |
| **TC-24** | Thu bù / hoàn tiền chênh lệch khi trả xe theo thời gian + quãng đường, đăng ký tài khoản `@hcmut.edu.vn`, sinh viên gửi báo lỗi thiết bị | `PASS` |

## 5. Checklist Test tay trực tiếp trên Giao diện Web (Manual UI Walkthrough)

### A. Đăng nhập & Luồng Student (`SCR-01` → `SCR-08`)
1. **Đăng ký & Đăng nhập (`SCR-01`):**
   - Tại màn hình đầu tiên, bấm **Register HCMUT Student**, thử nhập email khác đuôi `@hcmut.edu.vn` để thấy thông báo chặn, sau đó nhập `minhk.pham@hcmut.edu.vn` + MSSV mới để tạo tài khoản (tặng sẵn `50,000 VND`).
   - Bấm **Sign Out**, chọn thẻ demo **Nguyễn Văn A (`2348192`)** để vào nhanh quyền Student.
2. **Xem Hub & Đặt chỗ đỗ xe (`SCR-02`, `SCR-03`, `SCR-04`):**
   - Lọc thử `Cơ sở 1`, `Cơ sở 2`, `Tất cả` ở `Campus Hubs`, bấm **Parking** trên một Hub.
   - Chọn `Parking Only` hoặc `Parking + EV Charging` → bấm **Book Slot**.
   - Tại `Gate Passes` (`SCR-04`), bấm **Show QR** / **Check In** → **Check Out**, hoặc bấm **Test Sensor Error** trên vé `Confirmed` để kiểm tra tự động đánh dấu ô lỗi và đổi ô mới.
3. **Đặt lịch sạc & Theo dõi hàng đợi (`SCR-05`, `SCR-06`):**
   - Vào tab **Charging**, nhập mức pin hiện tại/mục tiêu → **Book Charger**.
   - Xem thứ tự ưu tiên trên `Charging Queue`, bấm **Start Charging**, thử **Report Fault** (tự động chuyển trụ sạc dự phòng) hoặc **Stop & Unplug**.
4. **Thuê xe & Báo hỏng nhanh (`SCR-07`) + Ví BKPay (`SCR-08`):**
   - Vào `Shared Bikes`, bấm **Unlock (30m)** trên xe sẵn sàng (`>= 30%` pin), sau đó bấm **Return B4-B6 Hub** ở mục `My Rides`.
   - Cuộn xuống thẻ **Report an Issue**, bấm **Report Issue** → gửi báo cáo sự cố thiết bị.
   - Vào **Wallet** (`SCR-08`), thử nạp `5,000` (bị chặn vì `< 10,000 VND`), sau đó bấm **+100,000 VND** và xem lịch sử cộng/trừ tiền.

### B. Luồng Field Staff (`SCR-09` → `SCR-12`)
1. Chuyển vai trò sang **Field Staff** (cột trái trên máy tính, hoặc Sign Out chọn **Lê Hoàng C**).
2. **`Transfer Tasks` (`SCR-09`) & `Active Transit` (`SCR-10`):**
   - Bấm **Pick Up** → **Drop Off** trên một lệnh để hoàn thành trọn vẹn, hoặc thử **Partial** (giao một phần), **Failed**, **Check Expired (>30m)**.
   - Mở `Active Transit` (`SCR-10`) để xem riêng các chuyến đang chạy kèm số chỗ trống thực tế (`Hub Dock Space`) tại từng Hub.
3. **`Report Fault` (`SCR-11`) & `Stock Check` (`SCR-12`):**
   - Gửi phiếu báo hỏng cho mã xe `BK-SCT-08` → xe lập tức tạm khóa kỹ thuật.
   - Xem tổng hợp xe, dock trống và trụ sạc hoạt động tại `Stock Check` (`SCR-12`).

### C. Luồng Operator (`SCR-13` → `SCR-18`)
1. Chuyển vai trò sang **Operator** (**Võ Minh D**). Có thể bấm nút **Mobile Frame / Desktop View** ở góc trên bên phải để xem ở cả 2 chế độ màn hình.
2. **`Hub Overview` & What-If Simulation (`SCR-13`):**
   - Bấm **Refresh Sensors** để cập nhật nhiệt độ và trạng thái Hub.
   - Chọn **Target Hub** + **Demand Scenario** → bấm **Run Simulation** → kiểm tra số xe ở 4 Hub bên dưới không bị đổi → bấm **Test >30m Expired** để xem chặn quá hạn → bấm **Create Transfer** để sinh lệnh điều phối thật.
3. **`Charging Load` (`SCR-14`) & `Transfers` (`SCR-15`):**
   - Bấm **Rebalance ...** ở `SCR-14` để cân bằng tải điện của từng Hub.
   - Tại `SCR-15`, thử tạo lệnh chuyển vượt số dock trống hoặc rút lố mức `Min` của Hub nguồn để kiểm tra thông báo chặn an toàn; sau đó tạo lệnh hợp lệ.
4. **`Alerts & Repairs` (`SCR-16`), `Pricing` (`SCR-17`), `Activity Log` (`SCR-18`):**
   - Bấm **Confirm** cảnh báo chưa đọc và **Mark Fixed** trên phiếu sửa chữa để khôi phục thiết bị về trạng thái hoạt động.
   - Đổi giá dịch vụ ở `Pricing` (`SCR-17`) → bấm **Save Rates**.
   - Mở `Activity Log` (`SCR-18`) để đối chiếu đầy đủ lịch sử sự kiện và chuyển trạng thái từ đầu phiên.

## 6. Cấu trúc thư mục
```text
smart-emobility-hub-mvp/
├── dist/
│   ├── index.html          # Giao diện chính (chạy trực tiếp hoặc qua server)
│   ├── styles.css          # Stylesheet đồng bộ từ src/ui/styles.css
│   └── app.bundle.js       # Bản đóng gói toàn bộ mã nguồn chạy trình duyệt
├── scripts/
│   └── build.mjs           # Script đóng gói ES module và kiểm tra cú pháp
├── src/
│   ├── domain/             # Enums trạng thái & các lớp thực thể (User, Hub, ...)
│   ├── repositories/       # Dữ liệu mẫu trong bộ nhớ cho Cơ sở 1 & Cơ sở 2
│   ├── services/           # Logic nghiệp vụ (đặt chỗ, sạc, thuê xe, điều phối, mô phỏng)
│   ├── controllers/        # Lớp điều phối trung gian
│   └── ui/                 # Render 18 màn hình & CSS
├── tests/
│   └── mvp.test.mjs        # Bộ 24 test tự động (TC-01..TC-24)
├── docs/                   # Tài liệu phân tích, kiến trúc và kịch bản demo
├── server.py               # Local HTTP server bằng Python
└── package.json
```
