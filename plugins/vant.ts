
import { defineNuxtPlugin } from '#app';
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
    Space
} from 'vant';

import 'vant/lib/index.css';
import {use} from "h3";

export default defineNuxtPlugin((nuxtApp) => {
    nuxtApp.vueApp
        .use(Row)
        .use(Col)
        .use(Image)
        .use(Icon)
        .use(Cell)
        .use(CellGroup)
        .use(Switch)
        .use(NavBar)
        .use(Field)
        .use(Form)
        .use(Divider)
        .use(Button)
        .use(PullRefresh)
});