import httpx
import json
from typing import Optional, List, Dict, Any
from ..config import DEEPSEEK_API_KEY, DEEPSEEK_BASE_URL


class DeepSeekService:
    """DeepSeek API服务"""
    
    def __init__(self):
        self.api_key = DEEPSEEK_API_KEY
        self.base_url = DEEPSEEK_BASE_URL
        self.headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json"
        }
    
    async def chat(
        self, 
        messages: List[Dict[str, str]], 
        model: str = "deepseek-chat",
        temperature: float = 0.7,
        max_tokens: int = 2000
    ) -> Optional[str]:
        """调用DeepSeek Chat API"""
        async with httpx.AsyncClient(timeout=60.0) as client:
            try:
                response = await client.post(
                    f"{self.base_url}/v1/chat/completions",
                    headers=self.headers,
                    json={
                        "model": model,
                        "messages": messages,
                        "temperature": temperature,
                        "max_tokens": max_tokens
                    }
                )
                response.raise_for_status()
                result = response.json()
                return result["choices"][0]["message"]["content"]
            except Exception as e:
                print(f"DeepSeek API调用失败: {e}")
                return None
    
    async def check_negative_news(self, exhibitor: str, exhibit_name: str) -> Dict[str, Any]:
        """检测展商/展品是否有负面新闻（使用联网搜索）"""
        prompt = f"""请搜索并分析以下展商和展品是否存在负面新闻或负面信息：

展商名称：{exhibitor}
展品名称：{exhibit_name}

请搜索相关新闻和信息，然后以JSON格式返回结果：
{{
    "has_negative_news": true/false,
    "news_summary": "负面新闻摘要（如果没有则为空字符串）",
    "news_sources": ["新闻来源1", "新闻来源2"],
    "risk_level": "high/medium/low/none",
    "details": "详细说明"
}}

只返回JSON，不要其他内容。"""
        
        messages = [
            {"role": "system", "content": "你是一个专业的信息调研助手，擅长搜索和分析企业及产品的相关新闻信息。请仔细搜索并客观分析。"},
            {"role": "user", "content": prompt}
        ]
        
        # 使用支持联网搜索的模型
        result = await self.chat(messages, model="deepseek-chat")
        
        if result:
            try:
                # 尝试解析JSON
                json_str = result.strip()
                if json_str.startswith("```json"):
                    json_str = json_str[7:]
                if json_str.startswith("```"):
                    json_str = json_str[3:]
                if json_str.endswith("```"):
                    json_str = json_str[:-3]
                return json.loads(json_str.strip())
            except json.JSONDecodeError:
                return {
                    "has_negative_news": False,
                    "news_summary": "",
                    "news_sources": [],
                    "risk_level": "none",
                    "details": f"无法解析结果: {result[:200]}"
                }
        
        return {
            "has_negative_news": None,
            "news_summary": "",
            "news_sources": [],
            "risk_level": "unknown",
            "details": "API调用失败"
        }
    
    async def score_exhibit(
        self, 
        exhibit: Dict[str, Any], 
        dimensions: List[Dict[str, Any]],
        custom_prompt: Optional[str] = None
    ) -> Dict[str, Any]:
        """AI评分展品"""
        dimensions_text = "\n".join([
            f"- {d['name']}（权重{d['weight']*100}%）: {d.get('description', '')}"
            for d in dimensions
        ])
        
        base_prompt = f"""请作为专业评委，对以下博览会展品进行多维度评分。

【展品信息】
- 展品名称：{exhibit.get('name', '未知')}
- 展商：{exhibit.get('exhibitor', '未知')}
- 国别：{exhibit.get('country', '未知')}
- 类别：{exhibit.get('category', '未知')}
- 介绍：{exhibit.get('description', '无')}

【评分维度】
{dimensions_text}

请按照以下JSON格式返回评分结果（每项分数0-100分）：
{{
    "scores": {{
        "维度名称1": 分数,
        "维度名称2": 分数,
        ...
    }},
    "weighted_score": 加权总分,
    "reasoning": "评分理由（200字以内）",
    "highlights": ["亮点1", "亮点2"],
    "concerns": ["不足1", "不足2"]
}}

只返回JSON，不要其他内容。"""
        
        if custom_prompt:
            prompt = f"{custom_prompt}\n\n{base_prompt}"
        else:
            prompt = base_prompt
        
        messages = [
            {"role": "system", "content": "你是一位专业的博览会展品评委，具有丰富的行业经验和专业眼光。请客观公正地进行评分。"},
            {"role": "user", "content": prompt}
        ]
        
        result = await self.chat(messages, model="deepseek-chat", temperature=0.3)
        
        if result:
            try:
                json_str = result.strip()
                if json_str.startswith("```json"):
                    json_str = json_str[7:]
                if json_str.startswith("```"):
                    json_str = json_str[3:]
                if json_str.endswith("```"):
                    json_str = json_str[:-3]
                return json.loads(json_str.strip())
            except json.JSONDecodeError:
                return {
                    "error": True,
                    "message": f"无法解析结果: {result[:200]}"
                }
        
        return {
            "error": True,
            "message": "API调用失败"
        }
    
    async def score_exhibit_with_image(
        self, 
        exhibit: Dict[str, Any], 
        dimensions: List[Dict[str, Any]],
        custom_prompt: Optional[str] = None
    ) -> Dict[str, Any]:
        """使用VLM对展品进行视觉+文本综合评分"""
        image_url = exhibit.get('image_url', '')
        
        dimensions_text = "\n".join([
            f"- {d['name']}（权重{d['weight']*100}%）: {d.get('description', '')}"
            for d in dimensions
        ])
        
        prompt = f"""请作为专业评委，结合展品图片和文字信息，对以下博览会展品进行多维度评分。

【展品信息】
- 展品名称：{exhibit.get('name', '未知')}
- 展商：{exhibit.get('exhibitor', '未知')}
- 国别：{exhibit.get('country', '未知')}
- 类别：{exhibit.get('category', '未知')}
- 介绍：{exhibit.get('description', '无')}

【评分维度】
{dimensions_text}

请仔细观察展品图片，结合文字介绍，按照以下JSON格式返回评分结果（每项分数0-100分）：
{{
    "scores": {{
        "维度名称1": 分数,
        "维度名称2": 分数,
        ...
    }},
    "weighted_score": 加权总分,
    "reasoning": "评分理由（200字以内）",
    "visual_analysis": "图片分析（外观、设计、工艺等方面的观察）",
    "highlights": ["亮点1", "亮点2"],
    "concerns": ["不足1", "不足2"]
}}

只返回JSON，不要其他内容。"""
        
        if custom_prompt:
            prompt = f"{custom_prompt}\n\n{prompt}"
        
        # 构建包含图片的消息
        if image_url:
            messages = [
                {"role": "system", "content": "你是一位专业的博览会展品评委，擅长从视觉和技术角度分析展品。"},
                {
                    "role": "user", 
                    "content": [
                        {"type": "text", "text": prompt},
                        {"type": "image_url", "image_url": {"url": image_url}}
                    ]
                }
            ]
            # 尝试使用视觉模型
            result = await self.chat(messages, model="deepseek-chat", temperature=0.3)
        else:
            # 没有图片时退回到纯文本评分
            return await self.score_exhibit(exhibit, dimensions, custom_prompt)
        
        if result:
            try:
                json_str = result.strip()
                if json_str.startswith("```json"):
                    json_str = json_str[7:]
                if json_str.startswith("```"):
                    json_str = json_str[3:]
                if json_str.endswith("```"):
                    json_str = json_str[:-3]
                return json.loads(json_str.strip())
            except json.JSONDecodeError:
                return {
                    "error": True,
                    "message": f"无法解析结果: {result[:200]}"
                }
        
        return {
            "error": True,
            "message": "API调用失败"
        }


# 创建服务实例
deepseek_service = DeepSeekService()

