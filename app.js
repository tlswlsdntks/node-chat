// import
const express = require("express");
const expressSession = require("express-session");
const cookieParser = require("cookie-parser");
const path = require("path");
const morgan = require("morgan");
const dotenv = require("dotenv");
const nunjucks = require("nunjucks");
const ColorHash = require("color-hash").default;

// config
dotenv.config();
const app = express();
app.set("port", process.env.PORT || 8005);
app.set("view engine", "html");
nunjucks.configure("views", {
  express: app,
  watch: true,
});
// ws 패키지 대신 Socket.IO를 연결합니다.
const socketIO = require("./socket");
const indexRouter = require("./routes");
// 서버를 실행할 때 몽고디비에 바로 접속할 수 있도록 서버와 몽구스를 연결합니다.
const connect = require("./schemas");
connect();

// common middleware
app.use(morgan("dev"));
app.use("/", express.static(path.join(__dirname, "public")));
// 이미지를 제공할 uploads 폴더를 express.static 미들웨어로 연결합니다.
app.use("/gif", express.static(path.join(__dirname, "uploads")));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser(process.env.COOKIE_SECRET));

// 이번에는 방에 입장할 때와 퇴장할 때 채팅방의 다른 사람에게 "#12C6B8님이 입장하셨습니다." 같은 시스템 메시지를 보내려고 합니다. 그런데 사용자의 이름은 세션에 들어 있습니다. Socket.IO에서 세션에 접근하려면 Socket.IO도 미들웨어를 사용할 수 있으므로 express-session을 공유하면 됩니다. app.js와 socket.js 간에 express-session 미들웨어를 공유하기 위해 변수로 분리하였습니다.
// 추가로 채팅방 접속자가 0명일 때 방을 제거하는 코드도 같이넣어 보겠습니다.
const sessionMiddleware = expressSession({
  secret: process.env.COOKIE_SECRET,
  cookie: {
    httpOnly: true,
    secure: false,
  },
  resave: false,
  saveUninitialized: false,
});
app.use(sessionMiddleware);

// 접속한 사용자에게 고유한 색상을 부여하려고 합니다. 익명 채팅이지만 자신과 남을 구별하기 위한 최소한의 사용자 정보는 필요합니다. 현재 우리가 사용할 수 있는 고유한 값은 세션 아이디(req.sessionID)와 소켓 아이디(socket.id)입니다. 그런데 매번 페이지를 이동할 때마다 소켓 연결이 해제되고 다시 연결되면서 소켓 아이디가 바뀌어 버립니다. 따라서 세션 아이디를 사용합니다.
// color-hash 패키지는 세션 아이디를 HEX 형식의 색상 문자열(#12C6B8 같은)로 바꿔주는 패키지입니다. 해시이므로 같은 세션 아이디는 항상 같은 색상 문자열로 바뀝니다. 단, 사용자가 많아질 경우에는 색상이 중복되는 문제가 있을 수 있습니다. 하지만 예제 정도 규모의 애플리케이션에는 충분히 사용할 수 있습니다.
app.use((req, res, next) => {
  if (!req.session.color) {
    const colorHash = new ColorHash();
    // req.sessionID는 express-session 미들웨어를 사용할 때 접근할 수 있는 속성입니다.
    // 세션에 color 속성이 없을 때에는 req.sessionID를 바탕으로 color 속성을 생성합니다. 앞으로 req.session.color를 사용자 아이디처럼 사용합니다.
    req.session.color = colorHash.hex(req.sessionID);
  }
  next();
});

// router
app.use("/", indexRouter);

// 404 not handler
app.use((req, res, next) => {
  const error = new Error(`${req.method} ${req.url} 라우터가 없습니다.`);
  error.status = 404;
  next(error);
});

// error middleware
app.use((err, req, res, next) => {
  res.locals.message = err.message;
  res.locals.error = process.env.NODE_ENV !== "production" ? err : {};
  res.status(err.status || 500).render("error");
});

// listen
const server = app.listen(app.get("port"), () => {
  console.log(app.get("port"), "번 포트에서 서버 대기 중입니다!");
});

// socket-io
socketIO(server, app, sessionMiddleware);
