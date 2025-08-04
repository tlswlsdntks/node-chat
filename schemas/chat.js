const mongoose = require("mongoose");
const { Schema } = mongoose;
const {
  Types: { ObjectId },
} = Schema;

const chatSchema = new Schema({
  // 채팅방 아이디(room)와 채팅을 한 사람(user), 채팅 내역(chat), GIF 이미지 주소(img), 채팅 시간(createdAt)을 저장합니다.
  room: {
    // room 필드는 Room 스키마와 연결하여 Room 컬렉션의 ObjectId가 들어가게 됩니다.
    type: ObjectId,
    required: true,
    ref: "Room",
  },
  user: {
    type: String,
    required: true,
  },
  // chat 또는 img 필드에 required 속성이 없는 이유는 채팅 메시지나 GIF 이미지 둘 중 하나만 저장하면 되기 때문입니다.
  chat: String,
  gif: String,
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model("Chat", chatSchema);
