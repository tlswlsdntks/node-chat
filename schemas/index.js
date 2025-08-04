const mongoose = require("mongoose");

// 보안을 위해 아이디와 비밀번호를 process.env로 분리하였습니다.
const { MONGO_ID, MONGO_PASSWORD, NODE_ENV } = process.env;
const MONGO_URL = `mongodb://${MONGO_ID}:${MONGO_PASSWORD}@localhost:27017/admin`;

const connect = () => {
  if (NODE_ENV !== "production") {
    mongoose.set("debug", true);
  }

  mongoose
    .connect(MONGO_URL, {
      // 데이터베이스의 이름이 gifchat으로 바뀌었습니다.
      dbName: "gifchat",
      // MongoDB의 새로운 URL 파서 사용을 활성화하는 옵션으로, 최신 버전에서는 권장됩니다.
      useNewUrlParser: true,
    })
    .then(() => {
      console.log("몽고디비 연결 성공");
    })
    .catch((err) => {
      console.error("몽고디비 연결 에러", err);
    });

  mongoose.connection.on("error", (error) => {
    console.error("몽고디비 연결 에러", err);
  });

  mongoose.connection.on("disconnected", () => {
    console.error("몽고디비 연결이 끊겼습니다. 연결을 재시도합니다.");
    connect();
  });
};

module.exports = connect;
