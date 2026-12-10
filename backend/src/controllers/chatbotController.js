import ChatHistory from '../models/ChatHistory.js';
import { generateChatbotReply } from '../services/chatbotService.js';

export async function sendChatMessage(req, res, next) {
  try {
    const { message, sessionId = 'default-session', countryContext = '' } = req.body;
    if (!message || !String(message).trim()) {
      return res.status(400).json({ message: 'Please enter a message.' });
    }

    const cleanMessage = String(message).trim().slice(0, 1500);
    const result = await generateChatbotReply({
      message: cleanMessage,
      countryContext,
    });

    const query = req.user
      ? { user: req.user._id, sessionId }
      : { sessionId, user: null };

    let history = await ChatHistory.findOne(query);
    if (!history) {
      history = new ChatHistory({
        user: req.user ? req.user._id : null,
        sessionId,
        countryContext,
        messages: [],
      });
    }

    history.messages.push(
      { role: 'user', content: cleanMessage, mode: result.mode },
      { role: 'assistant', content: result.reply, sources: result.sources, mode: result.mode }
    );
    if (countryContext) history.countryContext = countryContext;
    await history.save();

    return res.json({
      reply: result.reply,
      sources: result.sources,
      mode: result.mode,
      sessionId: history.sessionId,
    });
  } catch (err) {
    next(err);
  }
}

export async function getChatHistory(req, res, next) {
  try {
    const sessionId = req.query.sessionId || 'default-session';
    const query = req.user
      ? { user: req.user._id, sessionId }
      : { sessionId, user: null };

    const history = await ChatHistory.findOne(query).lean();
    return res.json({
      sessionId,
      messages: history?.messages || [],
    });
  } catch (err) {
    next(err);
  }
}
