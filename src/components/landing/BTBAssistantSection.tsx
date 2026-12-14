import { MessageCircle, Search, Sparkles } from 'lucide-react';
import { ROUTES } from '@/router/routes';
import { IntroLink, IntroSection } from './IntroSections';
import useIntroCopy from './useIntroCopy';

export default function BTBAssistantSection({ context }: { context: 'about' | 'why' | 'model' }) {
    const copy = useIntroCopy();
    const headings = {
        about: copy('Một trợ lý cho những lần tìm nguyên liệu', 'An assistant for finding ingredients'),
        why: copy('Tìm đúng thứ bạn cần, theo cách của bạn', 'Find what you need, your way'),
        model: copy('Từ ý tưởng đến danh sách mua hàng', 'From an idea to your shopping list'),
    };
    const features = [
        {
            icon: Search,
            title: copy('Tìm sản phẩm nhanh', 'Find products quickly'),
            text: copy('Nhập tên hoặc mã hàng để xem gợi ý, rồi lọc danh mục và thương hiệu phù hợp.', 'Search by name or SKU, explore suggestions, and filter by category or brand.'),
            to: ROUTES.CATALOG,
            action: copy('Khám phá sản phẩm', 'Browse products'),
        },
        {
            icon: Sparkles,
            title: copy('Tìm kiếm cùng AI', 'Search with AI'),
            text: copy('Chọn chế độ AI trên thanh tìm kiếm và mô tả món ăn hoặc nguyên liệu bạn đang tìm. BTB sẽ mở trang trợ lý theo yêu cầu của bạn.', 'Choose AI mode in the search bar and describe the dish or ingredients you need. BTB will open the assistant page with your request.'),
            to: ROUTES.AI_PAGE,
            action: copy('Thử trợ lý AI', 'Try the AI assistant'),
        },
        {
            icon: MessageCircle,
            title: copy('Trò chuyện khi mua sắm', 'Chat while you shop'),
            text: copy('Mở bong bóng trợ lý trên trang mua sắm để hỏi về nguyên liệu và tiếp tục cuộc trò chuyện. Đăng nhập tài khoản khách hàng để sử dụng.', 'Open the assistant bubble while shopping to ask about ingredients and continue the conversation. Sign in with a customer account to use it.'),
            to: ROUTES.HOME,
            action: copy('Đến trang mua sắm', 'Go shopping'),
        },
    ];

    return (
        <IntroSection label={copy('Công cụ AI', 'AI tools')} title={headings[context]}>
            <div className="intro-feature-grid">
                {features.map(({ icon: Icon, title, text, to, action }) => (
                    <article className="intro-feature" key={title}>
                        <Icon size={27} aria-hidden="true" />
                        <h3>{title}</h3>
                        <p>{text}</p>
                        <IntroLink to={to} secondary>{action}</IntroLink>
                    </article>
                ))}
            </div>
        </IntroSection>
    );
}
