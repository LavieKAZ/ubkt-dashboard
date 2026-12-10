"""Dữ liệu minh họa cho clip 5, 6: fixture gốc + các tình huống cần quay (không dùng dữ liệu thật)."""
import copy
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
FIXTURE = json.loads((ROOT / "tools/demo/fixture.json").read_text(encoding="utf-8"))
DIRECTIVE = "Ý kiến chỉ đạo của TTĐU"


def scenario():
    data = copy.deepcopy(FIXTURE)
    t = data["tables"]
    tasks = {row["id"]: row for row in t["ubkt_tasks"]}
    tasks["demo-ubnd-3"]["data"].update(coUnits=["MTTQ"], coUnit="MTTQ", soLanTraLai=1)
    for i, (doc, summary, body, director, deadline) in enumerate([
        ("88-CV/UBND", "Về rà soát hồ sơ đất đai tồn đọng", "Giao UBND phường rà soát, phân loại hồ sơ tồn đọng, báo cáo Thường trực Đảng ủy kết quả trước ngày 25/12/2026.", "bi_thu", "2026-12-25"),
        ("102-CV/MTTQ", "Về công tác chuẩn bị Tết Nguyên đán", "Giao UBND phường chủ trì, phối hợp Ủy ban MTTQ phường xây dựng kế hoạch chăm lo Tết cho hộ khó khăn.", "pho_bi_thu_tt", "2027-01-10"),
    ], start=1):
        t["ubkt_tasks"].append({"id": f"demo-cd-{i}", "data": {
            "id": f"demo-cd-{i}", "group": DIRECTIVE, "doc": doc, "coQuanBanHanh": "UBND phường" if i == 1 else "Ủy ban MTTQ phường",
            "ngayVanBan": "2026-12-08", "soDen": str(140 + i), "trichYeu": summary, "nguoiChiDao": director, "ngayButPhe": "2026-12-09",
            "conclusion": body, "unit": "UBND phường", "coUnits": ["MTTQ"] if i == 2 else [], "coUnit": "MTTQ" if i == 2 else "",
            "deadline": deadline, "loaiNhiemVu": "co_thoi_han", "vpduAssessment": "Chưa thẩm định", "tinhTrangThucHien": "dang_thuc_hien"}})
    base = {"task_id": "demo-ubnd-3", "author_position": "Chuyên viên", "ky_bao_cao": "2026-12"}
    t["task_progress_logs"] += [
        {**base, "id": "c56-1", "entry_type": "phoi_hop", "created_at": "2026-12-01T02:00:00Z", "author_id": "demo-unit-mttq",
         "author_role": "unit", "author_name": "Tài khoản đơn vị", "content": "Đã gửi danh sách hội viên tham gia giám sát."},
        {**base, "id": "c56-2", "entry_type": "cap_nhat", "created_at": "2026-12-08T02:00:00Z", "author_id": "demo-unit",
         "author_role": "unit", "author_name": "Tài khoản đơn vị", "content": "Đã rà soát 12/15 kiến nghị, đang đôn đốc 3 kiến nghị còn lại.",
         "han_che": "Một số đơn vị gửi hồ sơ chậm.", "kien_nghi": "Đề nghị Văn phòng Đảng ủy nhắc các đơn vị."},
        {**base, "id": "c56-3", "entry_type": "tra_lai", "created_at": "2026-12-10T02:00:00Z", "author_id": "demo-vpdu",
         "author_role": "vpdu", "author_name": "Văn phòng Đảng ủy", "content": "Đề nghị bổ sung số liệu cụ thể từng kiến nghị đã khắc phục."},
        {**base, "id": "c56-4", "entry_type": "phoi_hop", "created_at": "2026-12-11T02:00:00Z", "author_id": "demo-unit-mttq",
         "author_role": "unit", "author_name": "Tài khoản đơn vị", "content": "Ủy ban MTTQ phường đã giám sát 3 kiến nghị, kết quả đạt yêu cầu."},
        {"id": "c56-5", "task_id": "demo-02", "entry_type": "cap_nhat", "created_at": "2026-12-14T03:00:00Z", "author_id": "demo-unit-mttq",
         "author_role": "unit", "author_name": "Tài khoản đơn vị", "content": "Đã tổng hợp ý kiến góp ý dự thảo chương trình công tác.", "ky_bao_cao": "2026-12"},
        {"id": "c56-6", "task_id": "demo-01", "entry_type": "phoi_hop", "created_at": "2026-12-14T04:00:00Z", "author_id": "demo-unit-ubnd",
         "author_role": "unit", "author_name": "Tài khoản đơn vị", "content": "UBND phường đã gửi tài liệu phục vụ hội nghị.", "ky_bao_cao": "2026-12"},
    ]
    t["system_notifications"] = t["system_notifications"] + [
        {"id": "c56-notice", "unit_name": "UBND phường", "category": "task-updates", "title": "Nhắc báo cáo tiến độ tuần",
         "body": "Đơn vị còn 5 nhiệm vụ chủ trì chưa báo cáo tiến độ tuần này (14/12–20/12).", "action_page": "nhac-bao-cao-tuan",
         "created_at": "2026-12-15T01:00:00Z", "read_at": None}]
    return json.dumps(data, ensure_ascii=False)
