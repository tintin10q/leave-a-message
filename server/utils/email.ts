import auth from "~/server/middleware/auth";

const nodemailer = await import("nodemailer");

const image_url = "https://leaveamessage.app/emailicon.png";

export const sendAuthEmail = function (
  email: string,
  token_url: URL
): Promise<unknown> {
  const email_text = `Click this link to verify your email address for leave a message:<br> <a href="${token_url.toString()}">${token_url.toString()}</a>
<br>
    <img src="${image_url}" alt="Leave a message icon" width="200" height="200">
`;
  const transport = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: "quintencabo@gmail.com",
      pass: "wjjhzygtrajmeoyz",
    },
  });
  const mailOptions = {
    from: "quintencabo@gmail.com",
    to: email,
    subject: "Leave a message Authentication",
    html: email_text,
  };
  return transport.sendMail(mailOptions);
};

export const sendMessageNotificationEmail = function (options: {
  author_name: string;
  email: string;
  longitude: number;
  latitude: number;
}): Promise<unknown> {
  const { author_name, email, longitude, latitude } = options;
  const email_text = `${author_name} left you a message at <br> <a href="http://www.google.com/maps/place/${latitude},${longitude}">Latitude:${latitude}, Longitude:${longitude}</a>. Go check it out 😃
<br> 
<br> 
    <img src="${image_url}" alt="Leave a message icon" width="200" height="200">
`;
  const transport = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: "quintencabo@gmail.com",
      pass: "wjjhzygtrajmeoyz",
    },
  });
  const mailOptions = {
    from: "quintencabo@gmail.com",
    to: email,
    subject: `📍 ${author_name} left you a message at ${latitude},${longitude}`,
    html: email_text,
  };
  return transport.sendMail(mailOptions);
};
