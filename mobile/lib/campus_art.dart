import 'package:flutter/material.dart';

const ink = Color(0xff102f40);
const teal = Color(0xff006b60);
const sky = Color(0xffbce9fa);

class CampusArt extends StatelessWidget {
  const CampusArt({super.key});
  @override
  Widget build(BuildContext context) => const ExcludeSemantics(
    child: RepaintBoundary(
      child: CustomPaint(painter: CampusPainter(), size: Size.infinite),
    ),
  );
}

class CampusPainter extends CustomPainter {
  const CampusPainter();
  @override
  void paint(Canvas canvas, Size size) {
    canvas.clipRect(Offset.zero & size);
    canvas.scale(size.width / 480);
    canvas.translate(0, size.height * 480 / size.width - 310);
    final brush = Paint();
    void box(
      double x,
      double y,
      double w,
      double h,
      Color color, [
      double radius = 0,
    ]) {
      canvas.drawRRect(
        RRect.fromRectAndRadius(
          Rect.fromLTWH(x, y, w, h),
          Radius.circular(radius),
        ),
        brush..color = color,
      );
    }

    void dot(double x, double y, double radius, Color color) {
      canvas.drawCircle(Offset(x, y), radius, brush..color = color);
    }

    void triangle(
      double x,
      double y,
      double width,
      double height,
      Color color,
    ) {
      canvas.drawPath(
        Path()
          ..moveTo(x, y)
          ..relativeLineTo(width / 2, -height)
          ..relativeLineTo(width / 2, height)
          ..close(),
        brush..color = color,
      );
    }

    const cream = Color(0xfffff3d7),
        coral = Color(0xfff47657),
        dark = Color(0xffbb473b),
        blue = Color(0xff22536a);
    dot(353, 88, 53, const Color(0xffffcf55));
    for (final p in [
      const Offset(49, 72),
      const Offset(380, 126),
      const Offset(159, 18),
    ]) {
      box(p.dx, p.dy, 80, 11, Colors.white, 8);
      dot(p.dx + 26, p.dy, 13, Colors.white);
      dot(p.dx + 46, p.dy - 3, 18, Colors.white);
    }
    for (final p in [
      const Offset(133, 108),
      const Offset(155, 88),
      const Offset(293, 49),
    ]) {
      canvas.drawPath(
        Path()
          ..moveTo(p.dx - 9, p.dy - 4)
          ..relativeQuadraticBezierTo(6, 0, 9, 5)
          ..relativeQuadraticBezierTo(4, -5, 9, -5),
        Paint()
          ..color = ink
          ..style = PaintingStyle.stroke
          ..strokeWidth = 2.6
          ..strokeCap = StrokeCap.round,
      );
    }
    for (int i = 0; i < 12; i++) {
      dot(i * 45.0, 235, 46 + (i % 3) * 10.0, const Color(0xff78c9bd));
    }
    box(54, 172, 372, 119, coral);
    box(49, 163, 382, 10, ink);
    box(54, 173, 372, 6, dark);
    for (final x in [75.0, 110.0, 145.0, 316.0, 351.0, 386.0]) {
      for (final y in [189.0, 233.0]) {
        box(x, y, 19, 31, cream);
        box(x + 3, y + 3, 13, 26, blue);
        box(x + 3, y + 11, 13, 2, cream);
      }
    }
    box(208, 104, 64, 83, cream);
    box(202, 98, 76, 8, ink);
    box(239, 32, 3, 48, ink);
    box(242, 31, 34, 17, coral);
    triangle(199, 98, 82, 38, blue);
    dot(240, 131, 21, ink);
    dot(240, 131, 17, Colors.white);
    box(239, 118, 2.5, 14, ink);
    box(239, 130, 10, 2.5, ink);
    box(179, 193, 122, 93, dark);
    triangle(160, 196, 160, 45, ink);
    triangle(172, 193, 136, 36, cream);
    triangle(189, 189, 102, 25, coral);
    dot(240, 179, 6, cream);
    box(163, 195, 154, 9, cream);
    for (final x in [176.0, 207.0, 260.0, 291.0]) {
      box(x, 204, 13, 76, cream);
      box(x - 3, 204, 19, 6, const Color(0xffffce91));
    }
    box(227, 228, 26, 53, ink, 13);
    box(227, 250, 26, 35, ink);
    box(0, 282, 480, 28, const Color(0xff51b797));
    for (int i = 0; i < 3; i++)
      box(
        168 - i * 8.0,
        278 + i * 7.0,
        144 + i * 16.0,
        7,
        i.isEven ? cream : const Color(0xffebaf83),
      );
    for (final x in [28.0, 71.0, 416.0, 456.0]) {
      final y = x == 28 || x == 456 ? 185.0 : 225.0;
      box(x - 26, y - 37, 52, 83, teal, 28);
      box(x - 19, y - 32, 27, 55, const Color(0xff15957e), 18);
      box(x - 2, y + 8, 5, 284 - y, ink);
    }
    for (int i = 0; i < 16; i++) {
      final x = i * 34.0;
      if (x < 150 || x > 335)
        dot(
          x,
          308,
          24 + (i % 3) * 6.0,
          i.isEven ? teal : const Color(0xff128574),
        );
    }
  }

  @override
  bool shouldRepaint(CampusPainter oldDelegate) => false;
}

class CampusBackdrop extends StatelessWidget {
  const CampusBackdrop({super.key, required this.child});
  final Widget child;

  @override
  Widget build(BuildContext context) => Stack(
    fit: StackFit.expand,
    children: [
      const ExcludeSemantics(
        child: RepaintBoundary(child: CustomPaint(painter: _Landscape())),
      ),
      child,
    ],
  );
}

class _Landscape extends CustomPainter {
  const _Landscape();

  @override
  void paint(Canvas canvas, Size size) {
    final w = size.width;
    final h = size.height;
    final bounds = Offset.zero & size;
    canvas.clipRect(bounds);
    const skyGradient = LinearGradient(
      begin: Alignment.topCenter,
      end: Alignment.bottomCenter,
      colors: [Color(0xff91d9f5), Color(0xffccf2ee), Color(0xffffefc8)],
      stops: [0, .57, .9],
    );
    canvas.drawRect(bounds, Paint()..shader = skyGradient.createShader(bounds));

    final paint = Paint();
    void cloud(double x, double y, double scale) {
      canvas.save();
      canvas.translate(x, y);
      canvas.scale(scale);
      final shape = Path()
        ..moveTo(0, 0)
        ..cubicTo(0, -12, 12, -20, 26, -17)
        ..cubicTo(33, -51, 81, -49, 85, -16)
        ..cubicTo(99, -22, 116, -14, 116, 0)
        ..close();
      canvas.drawPath(shape, paint..color = const Color(0x99ffffff));
      canvas.restore();
    }

    cloud(-25, h * .24, 1.25);
    cloud(w - 105, h * .45, 1.15);
    cloud(w * .28, h * .1, .68);
    cloud(w * .73, h * .19, .89);

    // A folded paper plane follows a looping trail above the campus.
    if (w >= 850) {
      canvas.save();
      canvas.translate(w - 32, 28);
      final trail = Path()
        ..moveTo(-240, 4)
        ..cubicTo(-190, 40, -116, 30, -124, -4)
        ..cubicTo(-132, -30, -177, 21, -105, 32)
        ..quadraticBezierTo(-75, 36, -51, 16);
      final dashed = Paint()
        ..color = const Color(0xff398da3)
        ..style = PaintingStyle.stroke
        ..strokeCap = StrokeCap.round
        ..strokeWidth = 2;
      for (final curve in trail.computeMetrics()) {
        for (double d = 0; d < curve.length; d += 10) {
          canvas.drawPath(curve.extractPath(d, d + 4), dashed);
        }
      }
      canvas.drawPath(
        Path()
          ..moveTo(-61, 5)
          ..lineTo(0, -15)
          ..lineTo(-20, 28)
          ..lineTo(-37, 13)
          ..close(),
        paint..color = Colors.white,
      );
      canvas.drawPath(
        Path()
          ..moveTo(-44, 10)
          ..lineTo(0, -15)
          ..lineTo(-35, 15)
          ..lineTo(-40, 25)
          ..close(),
        paint..color = const Color(0xff358da9),
      );
      canvas.restore();
    }

    void hill(
      Color color,
      double start,
      double crest,
      double valley,
      double end,
    ) {
      final path = Path()
        ..moveTo(0, h)
        ..lineTo(0, h * start)
        ..cubicTo(w * .32, h * crest, w * .64, h * valley, w, h * end)
        ..lineTo(w, h)
        ..close();
      canvas.drawPath(path, paint..color = color);
    }

    hill(const Color(0xffa0e3c9), .86, .73, 1.08, .79);
    hill(const Color(0xff69cbbb), .93, 1.04, .78, .91);
    hill(const Color(0xff39ab9d), .94, .85, 1.13, .93);
  }

  @override
  bool shouldRepaint(_Landscape oldDelegate) => false;
}
