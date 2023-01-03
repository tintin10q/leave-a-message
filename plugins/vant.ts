import { defineNuxtPlugin } from "#app";
import {
  Row,
  Col,
  Icon,
  Image,
  Cell,
  CellGroup,
  Switch,
  NavBar,
  Field,
  Form,
  Divider,
  Button,
  PullRefresh,
  Checkbox,
  CheckboxGroup,
  Loading,
  Calendar,
  TimePicker,
  Popup,
} from "vant";
import "vant/lib/index.css";
import { use } from "h3";
import { Locale } from "vant";
import enUS from "vant/es/locale/lang/en-US";

export default defineNuxtPlugin((nuxtApp) => {
  Locale.use("en-US", enUS);
  nuxtApp.vueApp
    .use(Popup)
    .use(Row)
    .use(Col)
    .use(Image)
    .use(Calendar)
    .use(TimePicker)
    .use(Icon)
    .use(Cell)
    .use(CellGroup)
    .use(Switch)
    .use(NavBar)
    .use(Field)
    .use(Form)
    .use(Divider)
    .use(Button)
    .use(Checkbox)
    .use(CheckboxGroup)
    .use(PullRefresh)
    .use(Loading);
});
