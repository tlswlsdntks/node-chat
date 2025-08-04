const mongoose = require("mongoose");
const { Schema } = mongoose;

const roomSchema = new Schema({
  // 방 제목(title), 최대 수용 인원(max), 방장(owner), 비밀번호(password), 생성 시간(createdAt) 등을 받습니다.
  title: {
    type: String,
    required: true,
  },
  max: {
    // 수용 인원은 기본적으로 10명, 최소 인원은 2명 이상으로 설정합니다.
    type: Number,
    required: true,
    default: 10,
    min: 2,
  },
  owner: {
    type: String,
    required: true,
  },
  // 비밀번호는 required 속성이 없으므로 꼭 넣지 않아도 됩니다. 비밀번호를 설정한다면 비밀방, 설정하지 않으면 공개방입니다.
  password: String,
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model("Room", roomSchema);
