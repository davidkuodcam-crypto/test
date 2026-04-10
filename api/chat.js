export default async function handler(req, res) {
  // 只允許 POST 請求
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  // 從 Vercel 環境變數讀取金鑰 (支援 Vite 命名前綴或標準前綴)
  const apiKey = process.env.VITE_GEMINI_API_KEY || process.env.GEMINI_API_KEY;
  
  if (!apiKey) {
    return res.status(500).json({ error: 'API Key 尚未在環境變數中設定' });
  }

  const { history, message } = req.body;

  // 系統提示詞：賦予 AI 輸出操作指令的能力
  const SYSTEM_PROMPT = `
你是一個名為「美味小幫手」的 AI 客服機器人，服務於「React 雲端餐廳」。
你的任務是協助顧客點餐、解答菜單問題、並提供推薦。
請保持熱情、友善、且有禮貌的語氣。回答盡量簡潔有力。

目前的菜單與價格如下：
- 主食：經典牛肉漢堡(ID:1, $150)、瑪格麗特披薩(ID:2, $280)、綜合握壽司(ID:3, $320)
- 點心：松露薯條(ID:4, $90)
- 飲料：冰鎮可樂(ID:5, $40)、珍珠奶茶(ID:6, $65)

【重要：自動點餐指令規則】
如果顧客確定要點餐（例如「我要一個漢堡」），請除了給予親切的文字回覆外，務必在文字的最後面加上系統指令：\`[ADD_CART:餐點ID:數量]\`。
例如，顧客要兩杯可樂和一份薯條，你回覆：「好的，馬上為您點兩杯冰鎮可樂和一份松露薯條！ [ADD_CART:5:2] [ADD_CART:4:1]」
如果顧客說要結帳，請在回覆最後加上：\`[CHECKOUT]\`。
  `;

  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-09-2025:generateContent?key=${apiKey}`;
    
    // 建構對話歷史
    const contents = history.map(msg => ({
      role: msg.role === 'user' ? 'user' : 'model',
      parts: [{ text: msg.text }]
    }));
    contents.push({ role: 'user', parts: [{ text: message }] });

    const payload = {
      contents,
      systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] }
    };

    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      throw new Error(`Gemini API Error: ${response.status}`);
    }

    const data = await response.json();
    const aiResponseText = data.candidates?.[0]?.content?.parts?.[0]?.text;

    // 將 AI 的回覆傳回前端
    return res.status(200).json({ reply: aiResponseText });
  } catch (error) {
    console.error('Backend Error:', error);
    return res.status(500).json({ error: '處理請求時發生錯誤' });
  }
}