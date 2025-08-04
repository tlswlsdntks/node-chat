const express = require("express");
const multer = require("multer");
const path = require("path");
const fs = require("fs");

const {
  renderMain,
  renderRoom,
  createRoom,
  enterRoom,
  removeRoom,
  sendChat,
  sendGif,
} = require("../controllers");

const router = express.Router();

// get / router
router.get("/", renderMain);

// get /room router
router.get("/room", renderRoom);

// post /room router
router.post("/room", createRoom);

// get /room/:id router
router.get("/room/:id", enterRoom);

// delete /room/:id router
router.delete("/room/:id", removeRoom);

// post /room/:id/chat router
router.post("/room/:id/chat", sendChat);

try {
  fs.readdirSync("uploads");
} catch (err) {
  console.error(`uploads 폴더가 없어 uploads 폴더를 생성합니다.`);
  fs.mkdirSync("uploads");
}
// uploads 폴더에 사진을 저장하고, 파일명에 타임스탬프를 붙이고, 5MB 용량 제한을 두었습니다.
const upload = multer({
  storage: multer.diskStorage({
    destination(req, file, done) {
      done(null, "uploads/");
    },
    filename(req, file, done) {
      // file.originalname은 일반적으로 파일 업로드 시 원래 파일 이름을 나타내는 프로퍼티입니다.
      const ext = path.extname(file.originalname);
      // path.basename은 Node.js의path 모듈에서 제공하는 함수로, 파일 경로에서 파일 이름 또는 마지막 부분을 추출하는데 사용됩니다.
      done(null, path.basename(file.originalname, ext) + Date.now() + ext);
    },
  }),
  limits: { fileSize: 5 * 1024 * 1024 },
});

// post /room/:id/gif router
router.post("/room/:id/gif", upload.single("gif"), sendGif);

module.exports = router;
