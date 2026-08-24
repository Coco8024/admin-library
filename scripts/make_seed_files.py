# -*- coding: utf-8 -*-
"""生成种子 office 示例文件到 app/data/uploads"""
import os
from docx import Document
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment
from pptx import Presentation
from pptx.util import Inches, Pt

OUT = "/Users/xixi/Workbuddy/2026-08-15-08-37-26/app/data/uploads"
os.makedirs(OUT, exist_ok=True)

def docx_paragraphs(filename, title, paragraphs):
    doc = Document()
    doc.add_heading(title, 0)
    for h, body in paragraphs:
        if h:
            doc.add_heading(h, level=1)
        for p in body:
            doc.add_paragraph(p)
    doc.save(os.path.join(OUT, filename))

docx_paragraphs("seed_employee_handbook.docx", "员工手册模板（完整版）", [
    ("第一章 总则", [
        "为规范公司管理，明确员工权利与义务，依据国家相关法律法规，结合公司实际情况，特制定本手册。",
        "本手册适用于公司全体员工，包括正式员工、试用期员工及实习生。",
    ]),
    ("第二章 入职管理", [
        "新员工入职需提交身份证、学历证明、离职证明等材料，并签署劳动合同。",
        "试用期根据合同期限约定为一至六个月，试用期内双方均可依法解除劳动关系。",
    ]),
    ("第三章 考勤管理", [
        "公司实行标准工时制，每日工作 8 小时，每周工作 40 小时。",
        "员工请假需提前通过 OA 系统提交申请，紧急情况可事后补办手续。",
    ]),
    ("第四章 薪酬福利", [
        "薪酬由基本工资、岗位工资、绩效工资及补贴构成，于每月 10 日发放上月工资。",
        "公司依法为员工缴纳五险一金，并补充商业意外保险。",
    ]),
    ("第五章 离职管理", [
        "员工辞职需提前 30 日（试用期 3 日）书面通知公司。",
        "离职交接包括工作资料、办公设备、门禁卡等，交接完成后办理结算手续。",
    ]),
])

docx_paragraphs("seed_attendance_policy.docx", "考勤管理制度模板", [
    ("工作时间", [
        "周一至周五 9:00-18:00，其中 12:00-13:30 为午休时间。",
        "实行弹性打卡制度，迟到 30 分钟以内每月可免责 3 次。",
    ]),
    ("请假类别", [
        "事假：按天申请，不计薪；病假：需提供医院证明，按当地规定计薪。",
        "年假：工作满 1 年享有 5 天，逐年递增，最高 15 天。",
    ]),
    ("违纪处理", [
        "月度迟到累计 4 次以上，每次扣减绩效分 2 分。",
        "旷工一日扣发当日工资的 3 倍，连续旷工 3 日视为自动离职。",
    ]),
])

docx_paragraphs("seed_labor_contract.docx", "劳动合同范本（标准版）", [
    ("合同双方", [
        "甲方（用人单位）：__________　乙方（劳动者）：__________",
        "甲乙双方根据《中华人民共和国劳动合同法》，在平等自愿、协商一致的基础上签订本合同。",
    ]),
    ("合同期限", [
        "本合同为固定期限合同，自 ____ 年 __ 月 __ 日起至 ____ 年 __ 月 __ 日止，其中试用期 ____ 个月。",
    ]),
    ("工作内容与地点", [
        "乙方从事 __________ 岗位工作，工作地点为 __________。",
        "甲方可根据经营需要及乙方能力表现，依法合理调整乙方工作岗位。",
    ]),
    ("劳动报酬", [
        "乙方月工资为人民币 ______ 元（税前），于每月 __ 日以货币形式支付。",
        "加班工资按国家规定标准执行：工作日 1.5 倍、休息日 2 倍、法定节假日 3 倍。",
    ]),
])

# xlsx: 考勤统计表
wb = Workbook()
ws = wb.active
ws.title = "月度考勤统计"
header_fill = PatternFill("solid", fgColor="2563EB")
headers = ["工号", "姓名", "部门", "应出勤(天)", "实际出勤(天)", "迟到(次)", "早退(次)", "请假(天)", "加班(小时)", "备注"]
ws.append(headers)
for c in ws[1]:
    c.font = Font(bold=True, color="FFFFFF", size=11)
    c.fill = header_fill
    c.alignment = Alignment(horizontal="center")
data = [
    ["A001", "张三", "行政部", 22, 22, 1, 0, 0, 4, ""],
    ["A002", "李四", "行政部", 22, 21, 0, 0, 1, 2, "病假1天"],
    ["A003", "王五", "人事部", 22, 22, 2, 1, 0, 8, ""],
    ["A004", "赵六", "财务部", 22, 20, 0, 0, 2, 0, "年假2天"],
    ["A005", "钱七", "运营部", 22, 22, 0, 0, 0, 12, "项目加班"],
]
for row in data:
    ws.append(row)
for col, w in zip("ABCDEFGHIJ", [10, 10, 12, 12, 12, 10, 10, 10, 12, 14]):
    ws.column_dimensions[col].width = w
wb.save(os.path.join(OUT, "seed_attendance_sheet.xlsx"))

# xlsx: 报销登记表
wb2 = Workbook()
ws2 = wb2.active
ws2.title = "费用报销登记"
h2 = ["报销日期", "报销人", "部门", "费用类型", "金额(元)", "发票张数", "事由说明", "审批状态"]
ws2.append(h2)
for c in ws2[1]:
    c.font = Font(bold=True, color="FFFFFF")
    c.fill = PatternFill("solid", fgColor="16A34A")
rows2 = [
    ["2026-08-02", "张三", "行政部", "办公用品", 356.50, 2, "打印纸、签字笔", "已批准"],
    ["2026-08-05", "李四", "行政部", "差旅费", 1280.00, 5, "上海出差高铁+住宿", "审批中"],
    ["2026-08-09", "王五", "人事部", "招聘费用", 800.00, 1, "招聘网站会员充值", "已批准"],
    ["2026-08-12", "赵六", "财务部", "培训费", 2000.00, 1, "财务培训课程", "审批中"],
]
for r in rows2:
    ws2.append(r)
for col, w in zip("ABCDEFGH", [12, 10, 10, 12, 12, 10, 24, 10]):
    ws2.column_dimensions[col].width = w
wb2.save(os.path.join(OUT, "seed_expense_form.xlsx"))

# pptx: 入职培训课件
prs = Presentation()
slide_layout = prs.slide_layouts[1]
slides = [
    ("新员工入职培训", "行政部 · 2026年8月", "sub"),
    ("公司概况", "• 成立于 2015 年，现有员工 500 余人\n• 主营业务：企业服务与数字化解决方案\n• 企业文化：务实、协作、创新"),
    ("行政制度要点", "• 考勤：9:00-18:00，弹性打卡\n• 报销：每月 5 日前提交上月票据\n• 办公用品：每周三统一申领"),
    ("常用联系方式", "• 行政前台：分机 8001\n• IT 支持：分机 8002\n• HR 咨询：分机 8003"),
    ("欢迎加入", "祝工作顺利，共同成长！", "sub"),
]
for i, item in enumerate(slides):
    slide = prs.slides.add_slide(slide_layout)
    title = slide.shapes.title
    body = slide.placeholders[1]
    title.text = item[0]
    body.text = item[1]
    if len(item) > 2 and item[2] == "sub":
        title.text = ""
        tf = title.text_frame
        p = tf.paragraphs[0]
        from pptx.util import Pt
        run = p.add_run()
        run.text = item[0]
        run.font.size = Pt(40)
        run.font.bold = True
        body.text = item[1]
        body.text_frame.paragraphs[0].alignment = 1
prs.save(os.path.join(OUT, "seed_onboarding_training.pptx"))

docx_paragraphs("seed_meeting_room_sop.docx", "会议室预约管理SOP", [
    ("目的", ["规范会议室使用流程，提高会议室利用率，保障会议顺利进行。"]),
    ("预约流程", [
        "1. 登录 OA 系统「会议室预约」模块，选择日期、时段与会议室。",
        "2. 填写会议主题、参会人数及设备需求（投影/视频会议）。",
        "3. 系统自动发送确认邮件至组织者与全体参会人。",
    ]),
    ("使用规范", [
        "会议结束后请恢复桌椅摆放、带走文件与水杯，并关闭空调与灯光。",
        "连续两次预约未使用且不取消的部门，将被暂停预约权限一个月。",
    ]),
])

print("seed files generated:", sorted(os.listdir(OUT)))
