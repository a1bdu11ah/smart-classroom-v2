import 'package:flutter/material.dart';
import 'campus_art.dart';

class Brand extends StatelessWidget {
  const Brand({super.key});
  @override
  Widget build(BuildContext context) => Row(
    mainAxisSize: MainAxisSize.min,
    children: [
      Container(
        padding: const EdgeInsets.all(8),
        decoration: BoxDecoration(
          color: ink,
          borderRadius: BorderRadius.circular(13),
        ),
        child: const Icon(
          Icons.school_rounded,
          color: Color(0xffffd567),
          size: 24,
        ),
      ),
      const SizedBox(width: 10),
      const Text(
        'Class-Sync',
        style: TextStyle(
          fontWeight: FontWeight.w900,
          fontSize: 23,
          letterSpacing: -1,
          color: ink,
        ),
      ),
    ],
  );
}

class Welcome extends StatefulWidget {
  const Welcome({
    super.key,
    required this.email,
    required this.password,
    required this.busy,
    required this.error,
    required this.login,
  });
  final TextEditingController email, password;
  final String error;
  final bool busy;
  final VoidCallback login;
  @override
  State<Welcome> createState() => _WelcomeState();
}

class _WelcomeState extends State<Welcome> {
  bool hidden = true;
  @override
  Widget build(BuildContext context) {
    final wide = MediaQuery.sizeOf(context).width >= 850;
    final form = AutofillGroup(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        mainAxisSize: MainAxisSize.min,
        children: [
          const Text(
            'Welcome back!',
            style: TextStyle(
              fontSize: 32,
              fontWeight: FontWeight.w900,
              letterSpacing: -1.2,
              color: ink,
            ),
          ),
          const SizedBox(height: 5),
          const Text(
            'Sign in with your FYM University account.',
            style: TextStyle(color: Color(0xff516774), fontSize: 15),
          ),
          const SizedBox(height: 26),
          const Text(
            'University email',
            style: TextStyle(fontWeight: FontWeight.w700),
          ),
          const SizedBox(height: 8),
          TextField(
            controller: widget.email,
            keyboardType: TextInputType.emailAddress,
            autofillHints: const [AutofillHints.username],
            textInputAction: TextInputAction.next,
            decoration: const InputDecoration(
              hintText: 'Enter your email',
              prefixIcon: Icon(Icons.mail_outline_rounded),
            ),
          ),
          const SizedBox(height: 18),
          const Text('Password', style: TextStyle(fontWeight: FontWeight.w700)),
          const SizedBox(height: 8),
          TextField(
            controller: widget.password,
            obscureText: hidden,
            autofillHints: const [AutofillHints.password],
            onSubmitted: (_) {
              if (!widget.busy) widget.login();
            },
            decoration: InputDecoration(
              hintText: 'Enter your password',
              prefixIcon: const Icon(Icons.lock_outline_rounded),
              suffixIcon: IconButton(
                tooltip: hidden ? 'Show password' : 'Hide password',
                onPressed: () => setState(() => hidden = !hidden),
                icon: Icon(
                  hidden
                      ? Icons.visibility_outlined
                      : Icons.visibility_off_outlined,
                ),
              ),
            ),
          ),
          if (widget.error.isNotEmpty)
            Padding(
              padding: const EdgeInsets.only(top: 12),
              child: Text(
                widget.error,
                style: const TextStyle(color: Color(0xffaa3221)),
              ),
            ),
          const SizedBox(height: 24),
          FilledButton(
            onPressed: widget.busy ? null : widget.login,
            child: Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Text(widget.busy ? 'Signing in…' : 'Sign in'),
                const SizedBox(width: 12),
                if (!widget.busy) const Icon(Icons.arrow_forward_rounded),
              ],
            ),
          ),
        ],
      ),
    );
    final compact = MediaQuery.sizeOf(context).height < 700;
    final art = ColoredBox(
      color: sky,
      child: Stack(
        children: [
          Positioned.fill(
            child: TweenAnimationBuilder<double>(
              tween: Tween(
                begin: MediaQuery.disableAnimationsOf(context) ? 0 : 0.14,
                end: 0,
              ),
              curve: Curves.easeOutCubic,
              duration: const Duration(milliseconds: 700),
              builder: (context, offset, child) => FractionalTranslation(
                translation: Offset(0, offset),
                child: child,
              ),
              child: Align(
                alignment: Alignment.bottomCenter,
                child: SizedBox(
                  width: wide ? double.infinity : 440,
                  height: wide
                      ? 355
                      : compact
                      ? 182
                      : 248,
                  child: wide
                      ? const CampusArt()
                      : const FittedBox(
                          fit: BoxFit.fill,
                          child: SizedBox(
                            width: 480,
                            height: 310,
                            child: CampusArt(),
                          ),
                        ),
                ),
              ),
            ),
          ),
          Positioned(
            top: wide ? 36 : 18,
            left: wide ? 36 : 22,
            child: const Brand(),
          ),
          if (wide)
            const Positioned(
              left: 36,
              top: 122,
              child: Text(
                'Your campus,\nin sync.',
                style: TextStyle(
                  fontSize: 46,
                  height: 1.02,
                  fontWeight: FontWeight.w900,
                  color: ink,
                  letterSpacing: -2,
                ),
              ),
            ),
        ],
      ),
    );
    if (!wide)
      return SizedBox.expand(
        child: SingleChildScrollView(
          child: Column(
            children: [
              SizedBox(height: compact ? 236 : 302, child: art),
              Padding(
                padding: const EdgeInsets.fromLTRB(24, 26, 24, 32),
                child: ConstrainedBox(
                  constraints: const BoxConstraints(maxWidth: 420),
                  child: form,
                ),
              ),
            ],
          ),
        ),
      );
    return Center(
      child: SingleChildScrollView(
        padding: const EdgeInsets.all(32),
        child: Container(
          constraints: const BoxConstraints(maxWidth: 1050),
          clipBehavior: Clip.antiAlias,
          decoration: BoxDecoration(
            gradient: const LinearGradient(
              begin: Alignment.topRight,
              end: Alignment.bottomLeft,
              colors: [Color(0xfffff5d9), Color(0xffe7faf3), Color(0xffb6e8e9)],
            ),
            borderRadius: BorderRadius.circular(34),
            boxShadow: const [
              BoxShadow(
                color: Color(0x15133444),
                blurRadius: 40,
                offset: Offset(0, 15),
              ),
            ],
          ),
          child: IntrinsicHeight(
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Expanded(
                  child: ConstrainedBox(
                    constraints: const BoxConstraints(minHeight: 610),
                    child: art,
                  ),
                ),
                Expanded(
                  child: Padding(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 44,
                      vertical: 38,
                    ),
                    child: Center(child: form),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
