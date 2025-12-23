import os
from typing import List, Dict, Any, Optional
from openpyxl import load_workbook, Workbook
from openpyxl.styles import Font, Alignment, PatternFill, Border, Side
from io import BytesIO


class ExcelService:
    """Excel文件处理服务"""
    
    # 预期的列名映射（支持多种可能的列名）
    COLUMN_MAPPING = {
        "展品名称": ["展品名称", "名称", "产品名称", "name"],
        "展商": ["展商", "展商名称", "公司", "企业", "exhibitor"],
        "展商国别": ["展商国别", "国别", "国家", "country"],
        "展品类别": ["展品类别", "类别", "分类", "category"],
        "展品介绍": ["展品介绍", "介绍", "简介", "描述", "description"],
        "展品图片": ["展品图片", "图片", "图片链接", "image_url", "image"],
    }
    
    def parse_excel(self, file_path: str) -> Dict[str, Any]:
        """解析Excel文件"""
        try:
            wb = load_workbook(file_path, read_only=True, data_only=True)
            ws = wb.active
            
            # 获取表头
            headers = []
            for cell in ws[1]:
                headers.append(str(cell.value).strip() if cell.value else "")
            
            # 映射列索引
            column_indices = self._map_columns(headers)
            
            # 解析数据行
            exhibits = []
            errors = []
            
            for row_idx, row in enumerate(ws.iter_rows(min_row=2, values_only=True), start=2):
                try:
                    exhibit = self._parse_row(row, column_indices, row_idx)
                    if exhibit:
                        exhibits.append(exhibit)
                except Exception as e:
                    errors.append({"row": row_idx, "error": str(e)})
            
            wb.close()
            
            return {
                "success": True,
                "total": len(exhibits),
                "exhibits": exhibits,
                "errors": errors,
                "headers": headers,
                "column_mapping": column_indices
            }
            
        except Exception as e:
            return {
                "success": False,
                "error": str(e),
                "exhibits": [],
                "errors": []
            }
    
    def parse_excel_bytes(self, file_bytes: bytes) -> Dict[str, Any]:
        """从字节流解析Excel"""
        try:
            wb = load_workbook(BytesIO(file_bytes), read_only=True, data_only=True)
            ws = wb.active
            
            # 获取表头
            headers = []
            for cell in ws[1]:
                headers.append(str(cell.value).strip() if cell.value else "")
            
            # 映射列索引
            column_indices = self._map_columns(headers)
            
            # 解析数据行
            exhibits = []
            errors = []
            
            for row_idx, row in enumerate(ws.iter_rows(min_row=2, values_only=True), start=2):
                try:
                    exhibit = self._parse_row(row, column_indices, row_idx)
                    if exhibit:
                        exhibits.append(exhibit)
                except Exception as e:
                    errors.append({"row": row_idx, "error": str(e)})
            
            wb.close()
            
            return {
                "success": True,
                "total": len(exhibits),
                "exhibits": exhibits,
                "errors": errors,
                "headers": headers,
                "column_mapping": column_indices
            }
            
        except Exception as e:
            return {
                "success": False,
                "error": str(e),
                "exhibits": [],
                "errors": []
            }
    
    def _map_columns(self, headers: List[str]) -> Dict[str, int]:
        """映射列名到索引"""
        column_indices = {}
        headers_lower = [h.lower().strip() for h in headers]
        
        for field, possible_names in self.COLUMN_MAPPING.items():
            for name in possible_names:
                name_lower = name.lower()
                if name_lower in headers_lower:
                    column_indices[field] = headers_lower.index(name_lower)
                    break
                # 模糊匹配
                for idx, header in enumerate(headers_lower):
                    if name_lower in header or header in name_lower:
                        column_indices[field] = idx
                        break
        
        return column_indices
    
    def _parse_row(self, row: tuple, column_indices: Dict[str, int], row_idx: int) -> Optional[Dict[str, Any]]:
        """解析单行数据"""
        # 检查是否是空行
        if all(cell is None or str(cell).strip() == "" for cell in row):
            return None
        
        def get_value(field: str) -> Optional[str]:
            if field in column_indices:
                idx = column_indices[field]
                if idx < len(row) and row[idx] is not None:
                    return str(row[idx]).strip()
            return None
        
        name = get_value("展品名称")
        if not name:
            return None  # 展品名称是必填的
        
        return {
            "name": name,
            "exhibitor": get_value("展商") or "",
            "country": get_value("展商国别") or "",
            "category": get_value("展品类别") or "",
            "description": get_value("展品介绍") or "",
            "image_url": get_value("展品图片") or "",
            "row_number": row_idx
        }
    
    def export_to_excel(self, exhibits: List[Dict[str, Any]], include_scores: bool = True) -> bytes:
        """导出展品数据到Excel"""
        wb = Workbook()
        ws = wb.active
        ws.title = "展品评选结果"
        
        # 设置样式
        header_font = Font(bold=True, color="FFFFFF")
        header_fill = PatternFill(start_color="4472C4", end_color="4472C4", fill_type="solid")
        header_alignment = Alignment(horizontal="center", vertical="center")
        thin_border = Border(
            left=Side(style='thin'),
            right=Side(style='thin'),
            top=Side(style='thin'),
            bottom=Side(style='thin')
        )
        
        # 定义表头
        headers = ["序号", "展品名称", "展商", "国别", "类别", "展品介绍", "图片链接"]
        if include_scores:
            headers.extend([
                "负面新闻", "负面新闻详情",
                "AI评分", "AI评分理由",
                "最终评分", "人工备注", "状态"
            ])
        
        # 写入表头
        for col, header in enumerate(headers, start=1):
            cell = ws.cell(row=1, column=col, value=header)
            cell.font = header_font
            cell.fill = header_fill
            cell.alignment = header_alignment
            cell.border = thin_border
        
        # 写入数据
        for row_idx, exhibit in enumerate(exhibits, start=2):
            data = [
                row_idx - 1,
                exhibit.get("name", ""),
                exhibit.get("exhibitor", ""),
                exhibit.get("country", ""),
                exhibit.get("category", ""),
                exhibit.get("description", ""),
                exhibit.get("image_url", ""),
            ]
            
            if include_scores:
                # 处理AI评分显示
                ai_scores = exhibit.get("ai_scores", {})
                ai_score_str = ""
                if ai_scores and not ai_scores.get("error"):
                    scores = ai_scores.get("scores", {})
                    ai_score_str = ", ".join([f"{k}: {v}" for k, v in scores.items()])
                    weighted = ai_scores.get("weighted_score", "")
                    if weighted:
                        ai_score_str = f"总分: {weighted} | {ai_score_str}"
                
                final_scores = exhibit.get("final_scores", {})
                final_score_str = ""
                if final_scores:
                    scores = final_scores.get("scores", {})
                    final_score_str = ", ".join([f"{k}: {v}" for k, v in scores.items()])
                    weighted = final_scores.get("weighted_score", "")
                    if weighted:
                        final_score_str = f"总分: {weighted} | {final_score_str}"
                
                data.extend([
                    "是" if exhibit.get("has_negative_news") else ("否" if exhibit.get("has_negative_news") is False else "未检测"),
                    exhibit.get("negative_news_detail", ""),
                    ai_score_str,
                    exhibit.get("ai_reasoning", ""),
                    final_score_str,
                    exhibit.get("manual_notes", ""),
                    exhibit.get("status", ""),
                ])
            
            for col, value in enumerate(data, start=1):
                cell = ws.cell(row=row_idx, column=col, value=value)
                cell.border = thin_border
                cell.alignment = Alignment(vertical="center", wrap_text=True)
        
        # 调整列宽
        column_widths = [8, 25, 20, 10, 15, 50, 40]
        if include_scores:
            column_widths.extend([10, 40, 30, 50, 30, 30, 12])
        
        for col, width in enumerate(column_widths, start=1):
            ws.column_dimensions[chr(64 + col) if col <= 26 else f"A{chr(64 + col - 26)}"]\
                .width = width
        
        # 保存到字节流
        output = BytesIO()
        wb.save(output)
        output.seek(0)
        return output.getvalue()


# 创建服务实例
excel_service = ExcelService()

