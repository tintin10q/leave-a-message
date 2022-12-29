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
